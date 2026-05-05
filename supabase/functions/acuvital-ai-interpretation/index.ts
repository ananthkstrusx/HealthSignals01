/**
 * AcuVital AI Interpretation Edge Function
 * 
 * Generates role-appropriate AI interpretations of vital signs
 * Uses Anthropic Claude via Supabase AI Gateway
 */

import Anthropic from "npm:@anthropic-ai/sdk@0.30.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Prompt templates
const PATIENT_PROMPT = `You are a calm, educational health assistant. Analyze the following vital signs and provide a simple, reassuring explanation.

RULES:
- Use plain, non-medical language
- Never suggest medications or treatments
- Never provide emergency instructions (except "consult a healthcare provider")
- Focus on trends (stable, improving, worsening)
- Suggest lifestyle factors (hydration, rest, activity)
- Be calm and non-alarming
- Do not diagnose conditions

VITALS DATA:
{vitals_json}

Provide a JSON response with this exact structure:
{
  "summary": "A simple 1-2 sentence summary",
  "trends": [{"vital": "Heart Rate", "status": "stable", "note": "Within your normal range"}],
  "lifestyleSuggestions": ["Stay hydrated", "Consider light exercise"],
  "confidence": "high",
  "confidenceReason": "Based on 7 consistent readings"
}`;

const PHYSICIAN_PROMPT = `You are a clinical decision support system. Analyze the following vital signs and provide professional clinical insights.

RULES:
- Use clinical terminology
- Include trend deltas with timeframes
- Highlight cross-vital correlations
- Provide confidence scores
- Explain reasoning for flags
- Never auto-generate clinical notes
- Never trigger treatment decisions
- This is decision support only

VITALS DATA:
{vitals_json}

TIME WINDOW: {time_window}
READINGS COUNT: {readings_count}

Provide a JSON response with this exact structure:
{
  "clinicalSummary": "Clinical summary with key findings",
  "trendAnalysis": [{"vital": "HR", "delta": "+12 bpm", "timeframe": "48h", "significance": "Moderate elevation"}],
  "correlations": [{"vitals": ["HR", "SpO2"], "coefficient": 0.78, "interpretation": "Inverse relationship noted"}],
  "flaggedAnomalies": [{"description": "Elevated HR with declining SpO2", "severity": "medium", "rationale": "May indicate respiratory compensation", "confidence": 0.85}],
  "overallConfidence": 0.88,
  "modelVersion": "gemini-2.0-flash"
}`;

// Mask PHI patterns
function maskPHI(text: string): string {
  return text
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]')
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '[ID]');
}

// Validate no diagnostic language in patient output
function sanitizePatientOutput(text: string): string {
  return text
    .replace(/diagnos/gi, 'observation')
    .replace(/call 911/gi, 'consult a healthcare provider')
    .replace(/emergency/gi, 'prompt attention')
    .replace(/immediately/gi, 'soon');
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { patientId, viewerRole, vitalsData, interpretationType } = await req.json();

    if (!patientId || !viewerRole || !vitalsData || !interpretationType) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Mask any PHI in vitals data
    const maskedVitals = maskPHI(JSON.stringify(vitalsData, null, 2));

    // Build prompt based on interpretation type
    let prompt: string;
    if (interpretationType === 'patient') {
      prompt = PATIENT_PROMPT.replace('{vitals_json}', maskedVitals);
    } else {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      prompt = PHYSICIAN_PROMPT
        .replace('{vitals_json}', maskedVitals)
        .replace('{time_window}', `${weekAgo.toISOString()} to ${now.toISOString()}`)
        .replace('{readings_count}', String(vitalsData.readingsCount || 'Unknown'));
    }

    // Call Anthropic Claude
    const anthropic = new Anthropic();
    
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    // Extract the text content
    const textContent = response.content.find((c: { type: string }) => c.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from AI');
    }

    let aiText = (textContent as { type: 'text'; text: string }).text;

    // For patient view, sanitize output
    if (interpretationType === 'patient') {
      aiText = sanitizePatientOutput(aiText);
    }

    // Parse JSON from response
    let interpretation;
    try {
      // Try to extract JSON from the response
      const jsonMatch = aiText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        interpretation = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch {
      // If parsing fails, create a structured response
      interpretation = interpretationType === 'patient' 
        ? {
            summary: aiText.slice(0, 200),
            trends: [],
            lifestyleSuggestions: [],
            confidence: 'low',
            confidenceReason: 'Unable to fully parse AI response',
          }
        : {
            clinicalSummary: aiText.slice(0, 300),
            trendAnalysis: [],
            correlations: [],
            flaggedAnomalies: [],
            overallConfidence: 0.5,
            modelVersion: 'claude-sonnet-4-20250514',
          };
    }

    // Add metadata for physician view
    if (interpretationType === 'physician') {
      interpretation.inputMetadata = {
        timeWindowStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        timeWindowEnd: new Date().toISOString(),
        readingsCount: vitalsData.readingsCount || 0,
        vitalsUsed: Object.keys(vitalsData).filter(k => k !== 'readingsCount'),
      };
    }

    return new Response(
      JSON.stringify({ 
        interpretation,
        modelUsed: 'claude-sonnet-4-20250514',
        generatedAt: new Date().toISOString(),
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('AI interpretation error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate AI interpretation',
        details: error instanceof Error ? error.message : 'Unknown error',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
