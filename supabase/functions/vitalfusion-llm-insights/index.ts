import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { biomarkerData, userId } = await req.json();

    if (!lovableApiKey) {
      throw new Error('Lovable AI API key not configured');
    }

    const proprietaryNote = biomarkerData.proprietaryProcessing?.enabled 
      ? '\n\nNOTE: This data includes proprietary formula enhancements (Glucose proxy, HbA1c estimation, Cardiometabolic index, Cognitive health scoring, Stress recovery metrics, Vascular age calculation, Neurodegenerative risk assessment).'
      : '';

    // Construct biomarker context for LLM
    const biomarkerContext = `
Multi-Biomarker Vector Analysis:
- Vitals: HR ${biomarkerData.vitals?.heartRate || 'N/A'} bpm, HRV ${biomarkerData.vitals?.hrv || 'N/A'} ms, RR ${biomarkerData.vitals?.respiratoryRate || 'N/A'}/min, SpO₂ ${biomarkerData.vitals?.spO2 ?? 'N/A'}%, BP ${biomarkerData.vitals?.bloodPressure?.systolic || 'N/A'}/${biomarkerData.vitals?.bloodPressure?.diastolic || 'N/A'} mmHg
- Metabolic: Hemoglobin ${biomarkerData.metabolic?.hemoglobin || 'N/A'} g/dL, HbA1c ${biomarkerData.metabolic?.hbA1c ?? 'N/A'} %, Glucose ${biomarkerData.metabolic?.glucose || biomarkerData.metabolic?.bloodGlucose || 'N/A'} mg/dL, Cholesterol ${biomarkerData.metabolic?.cholesterol || biomarkerData.metabolic?.totalCholesterol || 'N/A'} mg/dL
- Cognitive: Attention ${biomarkerData.cognitive?.attention || 'N/A'}/100, Fatigue ${biomarkerData.cognitive?.fatigue || 'N/A'}/100
- Electrolytes: Na⁺, K⁺, Ca²⁺, Mg²⁺, Cl⁻ (proxy estimates)
- Renal: Creatinine, Urea (proxy estimates)
- Inflammation: CRP (proxy estimate)
- Composite Indices: Cardiometabolic, Cognitive Health, Stress Recovery, Vascular Age${proprietaryNote}
`;

    const systemPrompt = `You are a clinical AI assistant specializing in biomarker interpretation using Forecura proprietary algorithms.

The biomarker data includes measurements enhanced by multi-modal fusion formulas that combine:
- rPPG-derived vitals (HR, HRV, BP proxy, SpO₂, RR)
- Facial biomarker analysis (Hemoglobin, Glucose proxy, HbA1c proxy, Cholesterol, Bilirubin)
- Electrolyte & renal proxies (Na⁺, K⁺, Creatinine, Urea)
- Inflammation markers (CRP proxy)
- Cognitive metrics (Attention, Fatigue, Mood, Alertness)
- Neurodegenerative risk scores (Alzheimer's, Parkinson's, Dementia indices)
- Composite health indices (Cardiometabolic, Cognitive Health, Stress Recovery, Vascular Age)

Task:
1. Analyze biomarker values in clinical context with emphasis on proprietary composite scores
2. Detect trends, anomalies, or potential health risks
3. Generate user-friendly guidance emphasizing actionable insights
4. Generate clinician-ready summary with technical context
5. Highlight biomarkers suggesting lab confirmation
6. When proprietary formulas are used, acknowledge the advanced multi-modal analysis

Constraints:
- Do not make absolute diagnostic claims; provide guidance, trends, and screening insights only
- Keep explanations concise, clear, and actionable
- Ensure privacy-preserving output (no raw PII)
- Note confidence levels for proxy biomarkers
- Suggest lab confirmation where proxy accuracy is moderate or low

Output Format (JSON):
{
  "userGuidance": "Personalized health guidance for the individual (2-3 sentences)",
  "clinicianSummary": "Technical summary for healthcare providers (3-4 sentences)",
  "alerts": ["Alert 1", "Alert 2"]
}`;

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
      const errorText = await response.text();
      console.error('Lovable AI Gateway error:', response.status, errorText);
      throw new Error(`Lovable AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    // Try to parse JSON response
    let insights;
    try {
      insights = JSON.parse(content);
    } catch {
      // Fallback if not valid JSON
      insights = {
        userGuidance: content,
        clinicianSummary: "Analysis complete. Review full report for details.",
        alerts: []
      };
    }

    return new Response(JSON.stringify(insights), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in vitalfusion-llm-insights function:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      userGuidance: "Unable to generate insights at this time. Please try again.",
      clinicianSummary: "Error during analysis.",
      alerts: []
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});