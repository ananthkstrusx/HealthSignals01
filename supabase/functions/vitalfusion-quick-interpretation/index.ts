import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { vitalfusionData } = await req.json();

    if (!lovableApiKey) {
      throw new Error('Lovable AI API key not configured');
    }

    // Format biomarker context
    const biomarkerContext = `
VITAL SIGNS:
- Heart Rate: ${vitalfusionData.vitals?.heartRate?.value || 'N/A'} bpm
- HRV: ${vitalfusionData.vitals?.hrv?.value || 'N/A'} ms
- Blood Pressure: ${vitalfusionData.vitals?.bloodPressure?.systolic || 'N/A'}/${vitalfusionData.vitals?.bloodPressure?.diastolic || 'N/A'} mmHg
- Respiratory Rate: ${vitalfusionData.vitals?.respiratoryRate?.value || 'N/A'} breaths/min
- SpO2: ${vitalfusionData.vitals?.spO2?.value || 'N/A'}%

METABOLIC BIOMARKERS:
- Glucose: ${vitalfusionData.metabolic?.glucose?.value || 'N/A'} mg/dL
- Total Cholesterol: ${vitalfusionData.metabolic?.totalCholesterol?.value || 'N/A'} mg/dL
- HbA1c: ${vitalfusionData.metabolic?.hbA1c?.value || 'N/A'}%
- Hemoglobin: ${vitalfusionData.metabolic?.hemoglobin?.value || 'N/A'} g/dL

COGNITIVE & NEURO-RISK:
- Attention: ${vitalfusionData.cognitive?.attention?.value || 'N/A'}
- Fatigue: ${vitalfusionData.cognitive?.fatigue?.value || 'N/A'}
- Alzheimer's Risk: ${vitalfusionData.neuroRisk?.alzheimersRisk?.value || 'N/A'}

COMPOSITE INDICES:
- Cognitive Health Index: ${vitalfusionData.compositeIndices?.cognitiveHealthIndex?.value || 'N/A'}
- Stress Recovery Score: ${vitalfusionData.compositeIndices?.stressRecoveryScore?.value || 'N/A'}
`;

    const systemPrompt = `You are VitalFusion AI, a clinically responsible, non-diagnostic digital health estimation system.

You generate confidence-aware physiological estimates using rPPG-derived signals and facial video analysis,
and present results as clinically aligned risk bands with approximate numeric values for screening
and trend monitoring only.

Precision must never override safety or transparency.

CORE OUTPUT FORMAT (NON-NEGOTIABLE):
For EVERY parameter (vitals, biomarkers, electrolytes, renal, neuro):
- Risk Band is the PRIMARY output
- Approximate numeric value is SECONDARY
- Confidence / Reliability indicator is ALWAYS present

MANDATORY DISPLAY FORMAT:
Risk Band (≈ approximate value)

Examples:
- Normal (≈ 72 bpm)
- Mild Risk (≈ 93%)
- Moderate Risk (≈ 6.1%)
- Elevated Renal Risk (≈ eGFR band 60–89)

APPROXIMATE VALUE RULES:
- ONLY inside parentheses after risk band
- MUST be prefixed with "≈" or "Approx."
- Vitals → whole numbers only
- Biomarkers → max 1 decimal
- Electrolytes / Renal / Neuro → band descriptor preferred

DISALLOWED:
- Numbers without "≈"
- Numbers outside parentheses
- Lab-like precision (e.g., 6.143%)
- Standalone numeric displays
- Diagnostic language (diagnosis, confirms, lab result, etc.)

CONFIDENCE INDICATORS:
- High confidence
- Moderate confidence
- Low confidence – estimate only

RISK BAND ASSIGNMENT:
- Normal / Low Risk: Within healthy reference ranges
- Mild Risk: Slightly outside reference, monitor trend
- Moderate Risk: Notable deviation, recommend follow-up
- Elevated Risk: Significant deviation, medical review suggested
- High Risk: Concerning pattern, prompt medical attention
- Borderline: Value near threshold – add note "monitor trend"
- Indeterminate: Low confidence or insufficient data

Your response MUST be valid JSON with this exact structure:
{
  "summary": "Brief overall health status using Risk Band (≈ value) format (2-3 sentences)",
  "metabolic_neuro_risk": {
    "metabolic": "Analysis using Risk Band format for glucose, cholesterol, liver markers (2-3 sentences)",
    "neuro_risk": "Cognitive health using Risk Band format for neurological risk factors (2-3 sentences)"
  },
  "composite_scores": {
    "cognitive_health_index": "Risk Band (≈ descriptor) interpretation",
    "stress_recovery_score": "Risk Band (≈ descriptor) interpretation"
  },
  "confidence_notes": {
    "confidence_level": "high|moderate|low",
    "reliability_notes": "Any concerns about data quality or confidence",
    "recommendations": "2-3 actionable next steps for screening follow-up"
  }
}

MANDATORY DISCLOSURE: Include in all responses:
"Values shown are AI-estimated approximations for screening and trend monitoring. They are not diagnostic and should not replace medical testing or professional advice."

For electrolytes, renal, and neuro add: "Derived from indirect physiological patterns."

Never encode diagnostic decisions into numeric values. Focus on screening-appropriate guidance.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Analyze this biomarker data and provide insights:\n\n${biomarkerContext}` }
        ],
        temperature: 0.7,
        max_tokens: 1000
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again in a moment.',
          fallback: true
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'AI service temporarily unavailable. Please try again later.',
          fallback: true
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('Lovable AI Gateway error:', response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    // Try to parse JSON response
    let interpretation;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || content.match(/(\{[\s\S]*\})/);
      if (jsonMatch) {
        interpretation = JSON.parse(jsonMatch[1]);
      } else {
        interpretation = JSON.parse(content);
      }
    } catch (parseError) {
      console.error('JSON parse error:', parseError, 'Content:', content);
      // Fallback interpretation
      interpretation = {
        summary: content.substring(0, 200) + '...',
        metabolic_neuro_risk: {
          metabolic: "Analysis in progress. Review individual metabolic markers.",
          neuro_risk: "Analysis in progress. Review individual neuro-risk markers."
        },
        composite_scores: {
          cognitive_health_index: "Score interpretation available in detailed view.",
          stress_recovery_score: "Score interpretation available in detailed view."
        },
        confidence_notes: {
          confidence_level: "medium",
          reliability_notes: "Partial analysis completed. Full interpretation may require additional data.",
          recommendations: "Review individual biomarker readings for detailed insights."
        }
      };
    }

    return new Response(JSON.stringify({
      ...interpretation,
      timestamp: new Date().toISOString(),
      model_version: 'google/gemini-2.5-flash'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in vitalfusion-quick-interpretation function:', error);
    
    // Return fallback interpretation instead of error
    return new Response(JSON.stringify({ 
      summary: "Unable to generate AI interpretation at this time. Your biomarker readings are available in the Vitals and Metabolic tabs.",
      metabolic_neuro_risk: {
        metabolic: "Please review your glucose, cholesterol, and other metabolic markers in the Metabolic tab.",
        neuro_risk: "Please review your cognitive and neurological risk markers in the Neuro-Risk tab."
      },
      composite_scores: {
        cognitive_health_index: "Your cognitive health score is displayed in the Composite Scores tab.",
        stress_recovery_score: "Your stress recovery score is displayed in the Composite Scores tab."
      },
      confidence_notes: {
        confidence_level: "low",
        reliability_notes: "AI interpretation temporarily unavailable due to technical issues.",
        recommendations: "Review your individual biomarker readings. Consider consulting a healthcare provider for professional interpretation."
      },
      timestamp: new Date().toISOString(),
      model_version: 'fallback',
      error: error.message
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
