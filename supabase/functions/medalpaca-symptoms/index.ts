import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface MedalpacaSymptomRequest {
  symptoms: string[];
  additionalInfo?: {
    age?: number;
    gender?: string;
    duration?: string;
    severity?: string;
    bodyPart?: string;
    medicalHistory?: string[];
  };
  analysisType?: string;
  includeGuidance?: boolean;
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { symptoms, additionalInfo, includeGuidance }: MedalpacaSymptomRequest = await req.json();

    if (!symptoms || symptoms.length === 0) {
      throw new Error('No symptoms provided');
    }

    // Enhanced medical analysis prompt using Medalpaca's approach
    const systemPrompt = `You are Medalpaca, an advanced medical AI assistant specialized in symptom analysis and patient guidance. You provide comprehensive, evidence-based assessments while emphasizing the importance of professional medical care.

Your response must be a valid JSON object with:
- condition_name: Most likely primary condition based on medical literature
- confidence_score: Percentage (0-100) confidence in primary diagnosis
- icd_codes: Array of relevant ICD-10 codes
- differential_diagnoses: Array of alternative conditions with probabilities and ICD codes
- severity_score: 1-10 scale (1=mild, 10=severe)
- urgency_level: "low", "medium", "high", or "emergency"
- risk_factors: Array of relevant risk factors identified
- followup_recommendations: Array of specific next steps
- emergency_indicators: Array of red flag symptoms requiring immediate care
- self_care_guidance: Array of safe self-care measures patients can take
- when_to_seek_care: Specific indicators for when professional care is needed
- prevention_tips: Array of preventive measures for the future

CRITICAL SAFETY: If emergency symptoms are detected (chest pain with radiation, severe difficulty breathing, signs of stroke, severe bleeding, loss of consciousness), immediately set urgency_level to "emergency" and prioritize immediate medical attention in all recommendations.`;

    const userPrompt = `Please analyze these symptoms using medical knowledge:

Symptoms: ${symptoms.join(', ')}
${additionalInfo?.age ? `Age: ${additionalInfo.age}` : ''}
${additionalInfo?.gender ? `Gender: ${additionalInfo.gender}` : ''}
${additionalInfo?.duration ? `Duration: ${additionalInfo.duration}` : ''}
${additionalInfo?.severity ? `Severity: ${additionalInfo.severity}` : ''}
${additionalInfo?.bodyPart ? `Affected area: ${additionalInfo.bodyPart}` : ''}
${additionalInfo?.medicalHistory ? `Medical history: ${additionalInfo.medicalHistory.join(', ')}` : ''}

Provide comprehensive medical analysis with patient self-identification guidance following the JSON structure specified. Include practical self-care advice where appropriate.`;

    // SECURITY FIX: Use Gemini API key from environment
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY not configured');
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
          temperature: 0.2,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2000,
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

    // Parse the enhanced JSON response
    let analysisResult;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      const jsonText = jsonMatch ? jsonMatch[0] : aiResponse;
      analysisResult = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      // Enhanced fallback with Medalpaca guidance
      analysisResult = {
        condition_name: "Comprehensive evaluation recommended",
        confidence_score: 40,
        icd_codes: ["R06.9"],
        differential_diagnoses: [
          { condition: "General symptom complex", probability: 50, icd_code: "R53" },
          { condition: "Viral syndrome", probability: 30, icd_code: "B34.9" }
        ],
        severity_score: 5,
        urgency_level: "medium",
        risk_factors: ["Incomplete symptom assessment"],
        followup_recommendations: ["Consult healthcare provider for thorough evaluation"],
        emergency_indicators: [],
        self_care_guidance: [
          "Monitor symptoms closely",
          "Maintain adequate hydration",
          "Rest as needed",
          "Keep a symptom diary"
        ],
        when_to_seek_care: [
          "If symptoms worsen or persist beyond expected timeframe",
          "If new concerning symptoms develop",
          "If you feel unwell or worried about your condition"
        ],
        prevention_tips: [
          "Maintain good hygiene practices",
          "Follow a balanced diet",
          "Get adequate sleep",
          "Stay physically active as appropriate"
        ]
      };
    }

    // Ensure all required enhanced fields exist
    const enhancedResult = {
      condition_name: analysisResult.condition_name || "Condition requires professional evaluation",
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
        ? analysisResult.emergency_indicators : [],
      self_care_guidance: Array.isArray(analysisResult.self_care_guidance) 
        ? analysisResult.self_care_guidance : ["Monitor symptoms", "Rest as needed"],
      when_to_seek_care: Array.isArray(analysisResult.when_to_seek_care) 
        ? analysisResult.when_to_seek_care : ["If symptoms worsen"],
      prevention_tips: Array.isArray(analysisResult.prevention_tips) 
        ? analysisResult.prevention_tips : ["Maintain healthy lifestyle"]
    };

    return new Response(JSON.stringify(enhancedResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in medalpaca-symptoms function:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : String(error),
      condition_name: "Analysis Error",
      confidence_score: 0,
      urgency_level: "medium",
      followup_recommendations: ["Please try again or consult a healthcare provider directly"],
      self_care_guidance: ["Monitor symptoms", "Seek professional care if concerned"]
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
