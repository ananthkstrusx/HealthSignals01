
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { applySecurityHeaders } from '../_shared/securityPatch.ts';

serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Input expected: { features: NeuroFeatures } or raw modal inputs
    const { features, patientMeta } = await req.json();

    // ---- MOCK multi-agent psychiatric reasoning ----
    // These would invoke Neuro SAN Studio, deep learning models, XAI Toolkit etc.
    // Replace these mocks with real service calls as appropriate.
    const diagnostics = [
      {
        disorder: "Depression",
        confidence: 0.87,
        detected: features.speechSentiment?.sentimentScore < -0.25,
        explain: "Negative speech sentiment, elevated HRV, suppressed facial expressions",
        xaiFactors: [
          { feature: "Speech Sentiment Index", value: features.speechSentiment?.sentimentScore, weight: 0.38 },
          { feature: "Emotional State Index", value: features.hrvFeatures?.lf_hf_ratio, weight: 0.22 },
          { feature: "Facial Micro-Expression Index", value: features.microExpressions?.deltaFau, weight: 0.19 },
        ],
        interventions: [
          "Schedule follow-up with therapist",
          "Recommend mood-tracking journaling",
          "Cognitive Behavioral Therapy referral"
        ]
      },
      {
        disorder: "Anxiety",
        confidence: 0.72,
        detected: features.hrvFeatures?.lf_hf_ratio > 1.7,
        explain: "High LF/HF ratio, elevated cognitive load",
        xaiFactors: [
          { feature: "LF/HF Ratio", value: features.hrvFeatures?.lf_hf_ratio, weight: 0.41 },
          { feature: "Cognitive Load Index", value: features.eegFeatures?.cli, weight: 0.16 }
        ],
        interventions: [
          "Practice breathing exercises daily",
          "Mindfulness meditation app recommendation"
        ]
      },
      {
        disorder: "Schizophrenia",
        confidence: 0.61,
        detected: features.eegFeatures?.bandpower?.[0] > 2.5,
        explain: "Abnormal EEG spectral patterns detected",
        xaiFactors: [
          { feature: "EEG Bandpower", value: features.eegFeatures?.bandpower, weight: 0.55 },
        ],
        interventions: [
          "Psychiatric referral for comprehensive assessment"
        ]
      }
    ];

    // Compose explainable XAI report (demo string, include structure in production)
    const xaiReport = {
      summary: "Explainable AI report based on EEG, ECG (HRV), speech, and facial micro-expression features.",
      evidenceTable: diagnostics.map(d => ({
        disorder: d.disorder,
        explain: d.explain,
        confidence: d.confidence,
        mainFactors: d.xaiFactors
      })),
      recommendations: diagnostics.filter(d => d.detected).flatMap(d => d.interventions)
    };

    // Output response
    return new Response(JSON.stringify({
      meta: {
        engine: "Neuro SAN Studio",
        models: ["SAN-psy-v2", "DeepXAI-Toolkit", "ClinicalIntervene-v1"],
        reportGeneratedAt: new Date().toISOString(),
      },
      patientMeta: patientMeta ?? null,
      diagnostics,
      xaiReport
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error("neuro-diagnosis-engine error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
