import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch all users with active learned coefficients
    const { data: activeCoeffs, error: fetchError } = await supabase
      .from("acuvital_learned_coefficients")
      .select("user_id, hr_correction_factors, bp_ptt_coefficients, coefficient_version")
      .eq("is_active", true);

    if (fetchError) throw fetchError;
    if (!activeCoeffs?.length) {
      return new Response(JSON.stringify({ message: "No active coefficients to check", checked: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch master (synthetic) coefficients
    const { data: masters } = await supabase
      .from("clm_coefficients_master")
      .select("coefficient_name, value")
      .eq("is_active", true);

    const syntheticMap: Record<string, number> = {};
    for (const m of masters || []) {
      syntheticMap[m.coefficient_name] = m.value;
    }

    let totalChecked = 0;
    let totalDrifts = 0;
    let totalAutoCorrections = 0;

    for (const coeff of activeCoeffs) {
      // Extract user k values from JSONB
      const userCoeffs: Record<string, number> = {};
      const hrFactors = coeff.hr_correction_factors as Record<string, Record<string, number>> | null;
      if (hrFactors?.fitzpatrick) {
        const vals = Object.values(hrFactors.fitzpatrick);
        if (vals.length) userCoeffs.k_hr = vals.reduce((a: number, b: number) => a + b, 0) / vals.length;
      }

      const bpCoeffs = coeff.bp_ptt_coefficients as Record<string, number> | null;
      if (bpCoeffs?.systolic_base) userCoeffs.k_bp_systolic = bpCoeffs.systolic_base / 95;
      if (bpCoeffs?.diastolic_base) userCoeffs.k_bp_diastolic = bpCoeffs.diastolic_base / 60;

      for (const [name, currentK] of Object.entries(userCoeffs)) {
        const syntheticK = syntheticMap[name] ?? 1.0;
        const driftValue = Math.abs(currentK - syntheticK);
        const driftPercent = syntheticK !== 0 ? (driftValue / Math.abs(syntheticK)) * 100 : 0;

        let status = "ok";
        if (driftPercent > 25) status = "autocorrect";
        else if (driftPercent > 10) status = "warning";

        if (status !== "ok") {
          totalDrifts++;

          // Log drift
          await supabase.from("clm_drift_log").insert({
            user_id: coeff.user_id,
            coefficient_name: name,
            current_value: currentK,
            synthetic_value: syntheticK,
            drift_value: driftValue,
            drift_percent: driftPercent,
            status,
          });

          if (status === "autocorrect") {
            totalAutoCorrections++;
            // Log auto-correction in audit
            const corrected = currentK + 0.8 * (syntheticK - currentK);
            await supabase.from("clm_coefficient_audit").insert({
              user_id: coeff.user_id,
              coefficient_name: name,
              old_value: currentK,
              new_value: corrected,
              reason: `Batch drift auto-correction: ${driftPercent.toFixed(1)}% drift`,
              source: "autocorrect",
              version_from: coeff.coefficient_version,
              version_to: coeff.coefficient_version,
            });
          }
        }
        totalChecked++;
      }
    }

    return new Response(
      JSON.stringify({
        checked: totalChecked,
        users: activeCoeffs.length,
        drifts: totalDrifts,
        autoCorrections: totalAutoCorrections,
        timestamp: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("CLM batch drift check error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
