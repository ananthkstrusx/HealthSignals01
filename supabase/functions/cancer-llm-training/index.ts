import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing Supabase env vars");
}

function decodeJwtEmail(authHeader?: string | null): string | null {
  try {
    if (!authHeader) return null;
    const token = authHeader.replace("Bearer ", "");
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return (decoded?.email || decoded?.user_metadata?.email || "").toLowerCase();
  } catch (_e) {
    return null;
  }
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  const email = decodeJwtEmail(authHeader);
  const allowedEmails = [
    "asubramanian@trustr.ai",
    "asubramanian@forecura.ai",
  ];

  if (!email || !allowedEmails.includes(email)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { sessionId, action } = await req.json();

    if (!sessionId) {
      return new Response(JSON.stringify({ error: "Missing sessionId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action !== "start_training") {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Service role client for DB updates
    const supabase = createClient(SUPABASE_URL!, SERVICE_ROLE_KEY!);

    // Load session
    const { data: session, error: fetchErr } = await supabase
      .from("ai_cancer_llm_tuning_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (fetchErr || !session) {
      console.error("Fetch session error", fetchErr);
      return new Response(JSON.stringify({ error: "Session not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Basic pricing map per 1K tokens (simulated)
    const pricePer1k: Record<string, number> = {
      llama: 0.0005,
      mistral: 0.0004,
      "phi-4": 0.0006,
    };

    const total_epochs = session.total_epochs ?? 10;
    const batch_size = session.batch_size ?? 32;
    const max_tokens = session.max_tokens ?? 2048;
    const base = String(session.base_model || "llama").toLowerCase();
    const price = pricePer1k[base] ?? 0.0005;

    const estimatedTokens = total_epochs * batch_size * max_tokens;
    const estimatedCost = (estimatedTokens / 1000) * price;

    // Mark as training
    await supabase
      .from("ai_cancer_llm_tuning_sessions")
      .update({
        training_status: "training",
        started_at: new Date().toISOString(),
        current_epoch: 0,
        training_progress: 0,
        performance_metrics: {
          ...(session.performance_metrics || {}),
          estimated_tokens: estimatedTokens,
          estimated_cost_usd: Number(estimatedCost.toFixed(4)),
        },
      })
      .eq("id", sessionId);

    // Background training simulation
    const simulate = async () => {
      try {
        let trainLoss = 1.2;
        let valLoss = 1.4;
        for (let epoch = 1; epoch <= total_epochs; epoch++) {
          // Simulate compute
          await new Promise((r) => setTimeout(r, 1500));

          // Simple decreasing loss
          trainLoss = Math.max(0.05, trainLoss * (0.9 + Math.random() * 0.05));
          valLoss = Math.max(0.06, valLoss * (0.9 + Math.random() * 0.06));
          const progress = Math.round((epoch / total_epochs) * 100);

          const { error: upErr } = await supabase
            .from("ai_cancer_llm_tuning_sessions")
            .update({
              current_epoch: epoch,
              training_progress: progress,
              training_loss: Number(trainLoss.toFixed(4)),
              validation_loss: Number(valLoss.toFixed(4)),
              performance_metrics: {
                ...(session.performance_metrics || {}),
                last_epoch_duration_s: 1.5,
                throughput_samples_s: Number((batch_size / 1.5).toFixed(2)),
              },
            })
            .eq("id", sessionId);

          if (upErr) {
            console.error("Update during training failed", upErr);
          }
        }

        const modelArtifacts = {
          checkpoint_path: `/models/cancer-llm/${sessionId}/checkpoint-final.bin`,
          tokenizer_path: `/models/cancer-llm/${sessionId}/tokenizer.json`,
        };

        const totalTokensUsed = estimatedTokens * (0.9 + Math.random() * 0.2); // +-10%
        const totalCost = (totalTokensUsed / 1000) * price;

        await supabase
          .from("ai_cancer_llm_tuning_sessions")
          .update({
            training_status: "completed",
            completed_at: new Date().toISOString(),
            model_artifacts: modelArtifacts,
            performance_metrics: {
              ...(session.performance_metrics || {}),
              tokens_used: Math.round(totalTokensUsed),
              cost_usd: Number(totalCost.toFixed(4)),
              accuracy: Number((0.7 + Math.random() * 0.2).toFixed(3)),
            },
          })
          .eq("id", sessionId);
      } catch (e) {
        console.error("Training simulation failed", e);
        await supabase
          .from("ai_cancer_llm_tuning_sessions")
          .update({ training_status: "failed" })
          .eq("id", sessionId);
      }
    };

    // Kick off background process without blocking response
    // @ts-ignore - EdgeRuntime is available in Supabase Edge Functions
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(simulate()) ?? simulate();

    return new Response(
      JSON.stringify({
        message: "Training started",
        sessionId,
        estimated_tokens: estimatedTokens,
        estimated_cost_usd: Number(estimatedCost.toFixed(4)),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("cancer-llm-training error", error);
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
