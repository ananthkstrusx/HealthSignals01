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

    const authHeader = req.headers.get("Authorization");
    const { data: { user } } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    const { action, patient_id, simulation_type, parameters, duration_hours } = await req.json();

    switch (action) {
      case "run_simulation": {
        // Fetch model
        const { data: model } = await supabase
          .from("twinsphere_patient_models")
          .select("*")
          .eq("patient_id", patient_id)
          .single();

        if (!model) {
          throw new Error("Model not found. Initialize TwinSphere first.");
        }

        const startTime = Date.now();
        const organSystems = model.organ_systems;

        // Run simulation based on type
        let simulationResults;
        let outcomeTrajectories;

        switch (simulation_type) {
          case "medication_change":
            ({ results: simulationResults, trajectories: outcomeTrajectories } = 
              simulateMedicationChange(organSystems, parameters, duration_hours));
            break;

          case "lifestyle":
            ({ results: simulationResults, trajectories: outcomeTrajectories } = 
              simulateLifestyleChange(organSystems, parameters, duration_hours));
            break;

          case "intervention":
            ({ results: simulationResults, trajectories: outcomeTrajectories } = 
              simulateIntervention(organSystems, parameters, duration_hours));
            break;

          case "progression":
            ({ results: simulationResults, trajectories: outcomeTrajectories } = 
              simulateProgression(organSystems, parameters, duration_hours));
            break;

          default:
            throw new Error(`Unknown simulation type: ${simulation_type}`);
        }

        const computeTime = Date.now() - startTime;

        // Store simulation
        const { data: simulation, error } = await supabase
          .from("twinsphere_simulations")
          .insert({
            patient_id,
            model_id: model.id,
            simulation_type,
            input_parameters: parameters,
            simulation_results: simulationResults,
            outcome_trajectories: outcomeTrajectories,
            created_by: user?.id,
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ 
          simulation,
          compute_time_ms: computeTime,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_simulations": {
        const { data: simulations } = await supabase
          .from("twinsphere_simulations")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(10);

        return new Response(JSON.stringify({ simulations }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error("TwinSphere Simulations Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function simulateMedicationChange(organSystems: any, params: any, durationHours: number) {
  const { medication_type, dosage_change, target_system } = params;
  
  const trajectories = generateTrajectory(durationHours, (t) => {
    const baseEffect = dosage_change > 0 ? 5 : -3;
    const timeDecay = Math.exp(-t / (durationHours * 0.5));
    return baseEffect * (1 - timeDecay);
  });

  const finalEffect = trajectories[trajectories.length - 1]?.effect || 0;
  
  const results = {
    summary: `Medication ${medication_type} ${dosage_change > 0 ? 'increase' : 'decrease'} simulation`,
    primary_impact: {
      system: target_system || "cardiovascular",
      baseline_score: organSystems[target_system]?.score || 85,
      projected_score: Math.min(100, Math.max(0, (organSystems[target_system]?.score || 85) + finalEffect)),
      change: finalEffect,
    },
    secondary_effects: [
      { system: "metabolic", impact: finalEffect * 0.3, direction: finalEffect > 0 ? "positive" : "negative" },
      { system: "renal", impact: finalEffect * -0.2, direction: finalEffect < 0 ? "positive" : "negative" },
    ],
    confidence: 0.72,
    warnings: dosage_change > 50 ? ["High dosage change may require monitoring"] : [],
  };

  return { results, trajectories };
}

function simulateLifestyleChange(organSystems: any, params: any, durationHours: number) {
  const { lifestyle_factor, intensity } = params;
  
  const trajectories = generateTrajectory(durationHours, (t) => {
    // Lifestyle changes have gradual, cumulative effects
    const saturation = 1 - Math.exp(-t / (durationHours * 0.7));
    return intensity * 10 * saturation;
  });

  const finalEffect = trajectories[trajectories.length - 1]?.effect || 0;

  const results = {
    summary: `Lifestyle modification: ${lifestyle_factor} at intensity ${intensity}`,
    impact_timeline: "Gradual improvement expected over time",
    projected_improvements: {
      cardiovascular: { change: finalEffect * 0.4, confidence: 0.65 },
      metabolic: { change: finalEffect * 0.6, confidence: 0.7 },
      neurological: { change: finalEffect * 0.3, confidence: 0.6 },
    },
    sustainability_score: intensity <= 0.7 ? 0.85 : 0.55,
    recommendations: [
      "Gradual implementation recommended",
      "Monitor for adaptation period",
    ],
  };

  return { results, trajectories };
}

function simulateIntervention(organSystems: any, params: any, durationHours: number) {
  const { intervention_type, urgency } = params;

  const trajectories = generateTrajectory(durationHours, (t) => {
    // Interventions have immediate effect that stabilizes
    const immediateEffect = urgency === "high" ? 15 : 8;
    const stabilization = 1 - Math.exp(-t / 12);
    return immediateEffect * stabilization;
  });

  const results = {
    summary: `${intervention_type} intervention simulation`,
    immediate_response: {
      expected_improvement: urgency === "high" ? 15 : 8,
      time_to_effect: urgency === "high" ? "1-2 hours" : "4-6 hours",
    },
    long_term_outlook: {
      stabilization_expected: true,
      maintenance_required: intervention_type === "surgical" ? "post-op care" : "follow-up",
    },
    risk_factors: [
      "Individual response variation",
      "Complication probability: " + (urgency === "high" ? "5-8%" : "2-4%"),
    ],
    confidence: urgency === "high" ? 0.68 : 0.78,
  };

  return { results, trajectories };
}

function simulateProgression(organSystems: any, params: any, durationHours: number) {
  const { condition, progression_rate } = params;

  const trajectories = generateTrajectory(durationHours, (t) => {
    // Natural disease progression (usually negative)
    const declineRate = progression_rate || 0.1;
    return -declineRate * t / 24; // Decline per day
  });

  const avgScore = Object.values(organSystems)
    .map((s: any) => s.score)
    .reduce((a: number, b: number) => a + b, 0) / 6;

  const results = {
    summary: `Disease progression simulation for ${condition || "general condition"}`,
    baseline_status: {
      overall_score: avgScore,
      stability: avgScore > 75 ? "stable" : "declining",
    },
    projected_trajectory: {
      without_intervention: {
        score_at_end: Math.max(0, avgScore + trajectories[trajectories.length - 1]?.effect || 0),
        trend: "declining",
      },
      with_intervention: {
        potential_stabilization: avgScore * 0.95,
        recommended_actions: ["Early intervention", "Regular monitoring"],
      },
    },
    critical_milestones: [
      { threshold: 70, description: "Increased monitoring recommended" },
      { threshold: 60, description: "Intervention consideration" },
      { threshold: 50, description: "Urgent action required" },
    ],
  };

  return { results, trajectories };
}

function generateTrajectory(durationHours: number, effectFn: (t: number) => number) {
  const points = Math.min(48, Math.max(12, Math.floor(durationHours / 2)));
  const trajectory = [];

  for (let i = 0; i <= points; i++) {
    const t = (i / points) * durationHours;
    trajectory.push({
      time_hours: t,
      effect: effectFn(t),
      timestamp: new Date(Date.now() + t * 3600000).toISOString(),
    });
  }

  return trajectory;
}
