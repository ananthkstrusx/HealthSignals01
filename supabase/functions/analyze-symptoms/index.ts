
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { applySecurityHeaders } from '../_shared/securityPatch.ts';

interface SymptomAnalysisRequest {
  symptoms: string[];
  additionalInfo?: {
    age?: number;
    gender?: string;
    duration?: string;
    severity?: string;
    bodyPart?: string;
    medicalHistory?: string[];
  };
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { symptoms, additionalInfo }: SymptomAnalysisRequest = await req.json();

    if (!symptoms || symptoms.length === 0) {
      throw new Error('No symptoms provided');
    }

    // Build comprehensive prompt for medical analysis
    const systemPrompt = `You are a medical AI assistant specialized in symptom analysis. You must provide structured, evidence-based assessments while clearly stating that this is for informational purposes only and not a substitute for professional medical care.

Always respond with a valid JSON object containing:
- condition_name: Most likely primary condition
- confidence_score: Percentage (0-100) confidence in primary diagnosis
- icd_codes: Array of relevant ICD-10 codes
- differential_diagnoses: Array of alternative conditions with probabilities
- severity_score: 1-10 scale (1=mild, 10=severe)
- urgency_level: "low", "medium", "high", or "emergency"
- risk_factors: Array of relevant risk factors
- followup_recommendations: Array of specific next steps
- emergency_indicators: Array of red flag symptoms requiring immediate care

CRITICAL: If any emergency symptoms are detected (chest pain, difficulty breathing, stroke symptoms, severe bleeding, loss of consciousness), set urgency_level to "emergency" and emphasize immediate medical attention.`;

    const userPrompt = `Analyze these symptoms:
Symptoms: ${symptoms.join(', ')}
${additionalInfo?.age ? `Age: ${additionalInfo.age}` : ''}
${additionalInfo?.gender ? `Gender: ${additionalInfo.gender}` : ''}
${additionalInfo?.duration ? `Duration: ${additionalInfo.duration}` : ''}
${additionalInfo?.severity ? `Severity: ${additionalInfo.severity}` : ''}
${additionalInfo?.bodyPart ? `Body part: ${additionalInfo.bodyPart}` : ''}
${additionalInfo?.medicalHistory ? `Medical history: ${additionalInfo.medicalHistory.join(', ')}` : ''}

Provide comprehensive medical analysis following the JSON structure specified.`;

    // Use environment variable for API key
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('Gemini API key not configured');
    }
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `${systemPrompt}\n\n${userPrompt}`
          }]
        }],
        generationConfig: {
          temperature: 0.3,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1500,
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', errorText);
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates[0].content.parts[0].text;

    // Parse the JSON response
    let analysisResult;
    try {
      // Clean up the response text to extract JSON
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      const jsonText = jsonMatch ? jsonMatch[0] : aiResponse;
      analysisResult = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      // Fallback if JSON parsing fails
      analysisResult = {
        condition_name: "Unable to determine primary condition",
        confidence_score: 30,
        icd_codes: ["R06.9"],
        differential_diagnoses: [
          { condition: "General malaise", probability: 40, icd_code: "R53" },
          { condition: "Viral syndrome", probability: 30, icd_code: "B34.9" }
        ],
        severity_score: 5,
        urgency_level: "medium",
        risk_factors: ["Incomplete symptom information"],
        followup_recommendations: ["Consult healthcare provider for proper evaluation"],
        emergency_indicators: []
      };
    }

    // Ensure required fields exist and have sensible defaults
    const structuredResult = {
      condition_name: analysisResult.condition_name || "Condition requires further evaluation",
      confidence_score: Math.min(Math.max(analysisResult.confidence_score || 50, 0), 100),
      icd_codes: Array.isArray(analysisResult.icd_codes) ? analysisResult.icd_codes : ["R06.9"],
      differential_diagnoses: Array.isArray(analysisResult.differential_diagnoses) ? analysisResult.differential_diagnoses : [],
      severity_score: Math.min(Math.max(analysisResult.severity_score || 5, 1), 10),
      urgency_level: ['low', 'medium', 'high', 'emergency'].includes(analysisResult.urgency_level) 
        ? analysisResult.urgency_level : 'medium',
      risk_factors: Array.isArray(analysisResult.risk_factors) ? analysisResult.risk_factors : [],
      followup_recommendations: Array.isArray(analysisResult.followup_recommendations) 
        ? analysisResult.followup_recommendations : ["Consult healthcare provider"],
      emergency_indicators: Array.isArray(analysisResult.emergency_indicators) 
        ? analysisResult.emergency_indicators : []
    };

    return new Response(JSON.stringify(structuredResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in analyze-symptoms function:', error);
    return new Response(JSON.stringify({ 
      error: (error instanceof Error ? error.message : String(error)),
      condition_name: "Analysis Error",
      confidence_score: 0,
      urgency_level: "medium",
      followup_recommendations: ["Please try again or consult a healthcare provider directly"]
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
