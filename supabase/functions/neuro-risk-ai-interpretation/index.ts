import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { handleValidationError } from '../_shared/inputValidation.ts';

// Input validation schema
const requestSchema = z.object({
  neuroRiskData: z.object({
    neurodegenerativeIndex: z.number(),
    alzheimersRisk: z.number(),
    parkinsonsRisk: z.number(),
    dementiaRisk: z.number()
  }),
  userAge: z.number().min(18).max(120).optional(),
  userGender: z.string().optional(),
  additionalContext: z.string().max(1000).optional()
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const { neuroRiskData, userAge, userGender, additionalContext } = validationResult.data;

    console.log('Processing neuro-risk AI interpretation:', {
      alzheimersRisk: neuroRiskData.alzheimersRisk,
      parkinsonsRisk: neuroRiskData.parkinsonsRisk,
      dementiaRisk: neuroRiskData.dementiaRisk,
      neurodegenerativeIndex: neuroRiskData.neurodegenerativeIndex,
    });

    // Build comprehensive context for LLM
    const userContext = `
Patient Demographics:
- Age: ${userAge || 'Not provided'}
- Gender: ${userGender || 'Not provided'}
${additionalContext ? `- Additional Context: ${additionalContext}` : ''}

Neuro-Risk Assessment Results:
- Neurodegenerative Risk Index: ${neuroRiskData.neurodegenerativeIndex?.toFixed(2)}/100
- Alzheimer's Risk Score: ${neuroRiskData.alzheimersRisk?.toFixed(2)}/100
- Parkinson's Risk Score: ${neuroRiskData.parkinsonsRisk?.toFixed(2)}/100
- Dementia Risk Score: ${neuroRiskData.dementiaRisk?.toFixed(2)}/100

Data Sources:
- Facial micro-expression analysis
- Gaze tracking patterns
- Cognitive assessment via attention metrics
- Blink rate and tremor detection
- Speech latency patterns (if available)
`;

    const systemPrompt = `You are a clinical neurologist AI assistant specializing in neurodegenerative disease risk assessment. Your role is to provide:

1. **Clinical Interpretation**: Interpret the neuro-risk scores in a medically accurate yet accessible way
2. **Risk Stratification**: Explain what each risk level means (Low <20, Moderate 20-40, Elevated 40-60, High >60)
3. **Comparative Analysis**: Compare individual risk factors (Alzheimer's, Parkinson's, Dementia) to identify patterns
4. **Actionable Insights**: Provide evidence-based recommendations for monitoring and prevention
5. **Red Flags**: Identify concerning patterns that warrant clinical follow-up
6. **Contextual Factors**: Consider age, gender, and other demographic factors in interpretation

CRITICAL GUIDELINES:
- Always emphasize this is a screening tool, NOT a diagnostic test
- Be empathetic but medically accurate
- Recommend professional evaluation for elevated scores (>40)
- Provide lifestyle modifications backed by research
- Explain the multi-modal fusion methodology briefly
- Use clear, jargon-free language while maintaining clinical precision

OUTPUT FORMAT:
Provide a structured interpretation with:
1. Overall Assessment (2-3 sentences)
2. Individual Risk Analysis (Alzheimer's, Parkinson's, Dementia)
3. Key Findings & Patterns
4. Recommendations (Lifestyle, Monitoring, Clinical Follow-up)
5. Important Disclaimers`;

    // Call Lovable AI Gateway
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Please provide a comprehensive interpretation of the following neuro-risk assessment:\n\n${userContext}` }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const interpretation = aiResponse.choices?.[0]?.message?.content;

    if (!interpretation) {
      throw new Error('No interpretation generated');
    }

    console.log('AI interpretation generated successfully');

    return new Response(
      JSON.stringify({
        success: true,
        interpretation,
        metadata: {
          model: 'google/gemini-2.5-flash',
          timestamp: new Date().toISOString(),
          scores: {
            neurodegenerativeIndex: neuroRiskData.neurodegenerativeIndex,
            alzheimersRisk: neuroRiskData.alzheimersRisk,
            parkinsonsRisk: neuroRiskData.parkinsonsRisk,
            dementiaRisk: neuroRiskData.dementiaRisk,
          }
        }
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Error in neuro-risk-ai-interpretation:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        success: false 
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
});
