import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Required environment variables not configured");
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { 
      assessment_id,
      domain_scores,
      behavioral_vector,
      neuropsychiatry_vector,
      biomarker_vector,
      clinician_inputs
    } = await req.json();

    // Define fusion weights (can be customized)
    const weights = {
      alpha_cognitive: 0.35,
      beta_behavioral: 0.15,
      gamma_neuropsych: 0.25,
      lambda_biomarker: 0.20,
      delta_clinician: 0.05
    };

    const systemPrompt = `You are a multimodal clinical scoring AI computing the Cognitive Assessment Score (CAS++).

Fusion Algorithm:
F = α·θ + β·B + γ·N + λ·M
F' = F + δ·C
CAS++ = 100 × σ(W·F' + b)

Inputs:
- Domain Scores (θ): ${JSON.stringify(domain_scores)}
- Behavioral Vector (B): ${JSON.stringify(behavioral_vector)}
- Neuropsychiatry Vector (N): ${JSON.stringify(neuropsychiatry_vector)}
- Biomarker Vector (M): ${JSON.stringify(biomarker_vector)}
- Clinician Inputs (C): ${JSON.stringify(clinician_inputs || {})}

Fusion Weights:
${JSON.stringify(weights, null, 2)}

Compute:
1. Final CAS++ score (0-100)
2. Confidence score (0-1)
3. Interpretation band (excellent/normal/borderline/impaired/severely_impaired)
4. Top contributors (which modalities most influenced the score)
5. Clinical interpretation summary`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Compute the CAS++ multimodal fusion score with full explainability." }
        ],
        tools: [{
          type: "function",
          function: {
            name: "compute_cas_plus_plus",
            description: "Compute multimodal CAS++ score",
            parameters: {
              type: "object",
              properties: {
                cas_plus_plus: { type: "number", minimum: 0, maximum: 100 },
                confidence: { type: "number", minimum: 0, maximum: 1 },
                interpretation_band: { type: "string", enum: ["excellent", "normal", "borderline", "impaired", "severely_impaired"] },
                top_contributors: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      modality: { type: "string" },
                      contribution: { type: "number" },
                      description: { type: "string" }
                    }
                  }
                },
                cognitive_weight_map: { type: "object" },
                biocognitive_overlay: { type: "object" },
                neurobehavioral_contribution: { type: "object" },
                explainability_narrative: { type: "string" }
              },
              required: ["cas_plus_plus", "confidence", "interpretation_band", "top_contributors", "explainability_narrative"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "compute_cas_plus_plus" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(
          JSON.stringify({ error: `AI service error: ${response.status}` }),
          { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error("No tool call returned from AI");
    }

    const fusionResult = JSON.parse(toolCall.function.arguments);

    // Store fusion results in database
    const { error: fusionError } = await supabaseAdmin
      .from("cognitive_fusion_results")
      .insert({
        assessment_id,
        ...weights,
        cognitive_weight_map: fusionResult.cognitive_weight_map || {},
        biocognitive_overlay: fusionResult.biocognitive_overlay || {},
        neurobehavioral_contribution: fusionResult.neurobehavioral_contribution || {},
        explainability_narrative: fusionResult.explainability_narrative
      });

    if (fusionError) {
      console.error("Error storing fusion results:", fusionError);
    }

    // Update assessment with CAS++ score
    const { error: updateError } = await supabaseAdmin
      .from("ai_cognitive_assessments")
      .update({
        cas_plus_plus: fusionResult.cas_plus_plus,
        confidence_score: fusionResult.confidence,
        interpretation_band: fusionResult.interpretation_band,
        top_contributors: fusionResult.top_contributors,
        status: 'completed'
      })
      .eq("id", assessment_id);

    if (updateError) {
      console.error("Error updating assessment:", updateError);
    }

    return new Response(
      JSON.stringify(fusionResult),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in cognitive-fusion-score:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
