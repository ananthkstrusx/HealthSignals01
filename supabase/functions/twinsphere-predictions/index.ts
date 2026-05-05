import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RiskPrediction {
  condition: string;
  risk_score: number;
  confidence: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  key_factors: string[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, patient_id, horizon } = await req.json();

    switch (action) {
      case "generate_predictions": {
        // Fetch model and recent snapshots
        const { data: model } = await supabase
          .from("twinsphere_patient_models")
          .select("*")
          .eq("patient_id", patient_id)
          .single();

        if (!model) {
          throw new Error("Model not found. Initialize TwinSphere first.");
        }

        const { data: snapshots } = await supabase
          .from("twinsphere_state_snapshots")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(10);

        const organSystems = model.organ_systems;
        const horizons = horizon ? [horizon] : ["6h", "12h", "24h", "48h", "7d"];
        const predictions = [];

        for (const h of horizons) {
          const predictedState = predictFutureState(organSystems, snapshots, h);
          const riskScores = calculateRiskScores(predictedState, h);
          const confidenceBounds = calculateConfidenceBounds(predictedState, h);
          const causalFactors = identifyCausalFactors(organSystems, riskScores);

          const prediction = {
            patient_id,
            model_id: model.id,
            prediction_horizon: h,
            predicted_state: predictedState,
            risk_scores: riskScores,
            confidence_bounds: confidenceBounds,
            causal_factors: causalFactors,
          };

          predictions.push(prediction);
        }

        // Store predictions
        const { data: storedPredictions, error } = await supabase
          .from("twinsphere_predictions")
          .insert(predictions)
          .select();

        if (error) throw error;

        return new Response(JSON.stringify({ predictions: storedPredictions }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_predictions": {
        const { data: predictions } = await supabase
          .from("twinsphere_predictions")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(horizon ? 1 : 5);

        return new Response(JSON.stringify({ predictions }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error("TwinSphere Predictions Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function predictFutureState(organSystems: any, snapshots: any[], horizon: string): any {
  const horizonMultiplier: Record<string, number> = {
    "6h": 0.02,
    "12h": 0.04,
    "24h": 0.08,
    "48h": 0.15,
    "7d": 0.25,
  };

  const multiplier = horizonMultiplier[horizon] || 0.05;
  const trend = calculateTrend(snapshots);

  // Predict future organ scores based on trend
  const predictedSystems: Record<string, any> = {};
  
  for (const [system, data] of Object.entries(organSystems)) {
    const currentScore = (data as any).score;
    const trendAdjustment = trend[system] || 0;
    const predictedScore = Math.max(
      0,
      Math.min(100, currentScore + trendAdjustment * multiplier * 100)
    );

    predictedSystems[system] = {
      ...(data as any),
      predicted_score: predictedScore,
      change: predictedScore - currentScore,
    };
  }

  return predictedSystems;
}

function calculateTrend(snapshots: any[]): Record<string, number> {
  if (!snapshots || snapshots.length < 2) {
    return {
      cardiovascular: 0,
      respiratory: 0,
      metabolic: 0,
      neurological: 0,
      renal: 0,
      hepatic: 0,
    };
  }

  const trends: Record<string, number> = {};
  const systems = ["cardiovascular", "respiratory", "metabolic", "neurological", "renal", "hepatic"];

  for (const system of systems) {
    const scores = snapshots
      .map((s) => s.organ_scores?.[system])
      .filter((s) => s !== undefined);
    
    if (scores.length >= 2) {
      // Simple linear trend
      const recent = scores.slice(0, Math.min(5, scores.length));
      const avgRecent = recent.reduce((a, b) => a + b, 0) / recent.length;
      const avgOlder = scores.slice(-5).reduce((a, b) => a + b, 0) / Math.min(5, scores.length);
      trends[system] = (avgRecent - avgOlder) / 100; // Normalized trend
    } else {
      trends[system] = 0;
    }
  }

  return trends;
}

function calculateRiskScores(predictedState: any, horizon: string): RiskPrediction[] {
  const risks: RiskPrediction[] = [];

  // Cardiovascular risk
  const cardioScore = predictedState.cardiovascular?.predicted_score || 85;
  if (cardioScore < 70) {
    risks.push({
      condition: "Cardiovascular Event",
      risk_score: Math.max(0, 100 - cardioScore),
      confidence: 0.75,
      trend: cardioScore < 60 ? 'increasing' : 'stable',
      key_factors: ["Elevated heart rate", "Blood pressure variation"],
    });
  }

  // Respiratory risk
  const respScore = predictedState.respiratory?.predicted_score || 88;
  if (respScore < 75) {
    risks.push({
      condition: "Respiratory Compromise",
      risk_score: Math.max(0, 100 - respScore),
      confidence: 0.72,
      trend: respScore < 65 ? 'increasing' : 'stable',
      key_factors: ["SpO2 decline", "Respiratory rate elevation"],
    });
  }

  // Metabolic risk
  const metabScore = predictedState.metabolic?.predicted_score || 78;
  if (metabScore < 70) {
    risks.push({
      condition: "Metabolic Dysregulation",
      risk_score: Math.max(0, 100 - metabScore),
      confidence: 0.68,
      trend: 'stable',
      key_factors: ["Glucose variability", "HbA1c trend"],
    });
  }

  // General deterioration risk
  const avgScore = Object.values(predictedState)
    .map((s: any) => s.predicted_score)
    .reduce((a: number, b: number) => a + b, 0) / 6;

  risks.push({
    condition: "Overall Health Deterioration",
    risk_score: Math.max(0, 100 - avgScore),
    confidence: 0.8,
    trend: avgScore < 70 ? 'increasing' : avgScore > 85 ? 'decreasing' : 'stable',
    key_factors: ["Multi-system decline", "Stability index drop"],
  });

  return risks;
}

function calculateConfidenceBounds(predictedState: any, horizon: string): Record<string, { lower: number; upper: number }> {
  const uncertaintyMultiplier: Record<string, number> = {
    "6h": 0.05,
    "12h": 0.08,
    "24h": 0.12,
    "48h": 0.18,
    "7d": 0.25,
  };

  const mult = uncertaintyMultiplier[horizon] || 0.1;
  const bounds: Record<string, { lower: number; upper: number }> = {};

  for (const [system, data] of Object.entries(predictedState)) {
    const score = (data as any).predicted_score;
    bounds[system] = {
      lower: Math.max(0, score - score * mult),
      upper: Math.min(100, score + score * mult),
    };
  }

  return bounds;
}

function identifyCausalFactors(organSystems: any, risks: RiskPrediction[]): Record<string, string[]> {
  const factors: Record<string, string[]> = {};

  for (const risk of risks) {
    factors[risk.condition] = risk.key_factors;
  }

  // Add cross-system factors
  factors["Inter-system Dependencies"] = [
    "Cardio-respiratory coupling",
    "Metabolic-hepatic interaction",
    "Neuro-cardiovascular regulation",
  ];

  return factors;
}
