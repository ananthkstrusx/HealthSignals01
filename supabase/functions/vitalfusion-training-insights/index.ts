import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { session } = await req.json();
    
    // Prepare training summary for LLM
    const metricsText = Object.entries(session.metrics)
      .map(([biomarker, metrics]: [string, any]) => 
        `${biomarker}: Accuracy ${metrics.accuracy.toFixed(1)}%, Sensitivity ${metrics.sensitivity.toFixed(1)}%, Specificity ${metrics.specificity.toFixed(1)}%, R² ${metrics.r2.toFixed(3)}`
      ).join('\n');
    
    const improvementsText = session.improvements
      .map((imp: any) => 
        `${imp.biomarker}: ${imp.before.toFixed(1)}% → ${imp.after.toFixed(1)}% (${imp.improvement > 0 ? '+' : ''}${imp.improvement.toFixed(1)}%)`
      ).join('\n');
    
    const prompt = `You are an expert ML engineer analyzing biomarker estimation model training results with population and environmental adjustments.

Training Session Summary:
- Training Samples: ${session.trainingSamples.toLocaleString()}
- Validation Samples: ${session.validationSamples.toLocaleString()}
- Duration: ${(session.duration / 1000).toFixed(1)}s

Performance Metrics:
${metricsText}

Accuracy Improvements:
${improvementsText}

Model Enhancement Context:
- Population factors: Fitzpatrick skin type (I-VI), BMI, ethnicity clusters
- Environmental corrections: Ambient lighting (lux, color temperature), signal quality
- Domain adaptation: Loss weighting, fairness constraints (ΔR² < 0.1, ΔMAE < 10%)
- Interaction features: rPPG × skin tone, Hb × BMI, lighting × CRP noise

Provide a concise, clinical analysis covering:
1. Overall training performance and quality assessment
2. Impact of population/environmental adjustments on accuracy
3. Which biomarkers achieved excellent accuracy (>90%) and clinical readiness
4. Fairness metrics: Any group-level performance disparities?
5. Which biomarkers need improvement and specific recommendations
6. Sensitivity/specificity balance and clinical implications
7. Next steps for model optimization and domain adaptation refinement

Keep the response professional, focused on fairness and generalization, and actionable for a medical AI system.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert medical AI and ML engineer specializing in biomarker estimation and model validation. Provide clear, clinically-focused insights.' 
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1000
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const insights = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ insights }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Error in vitalfusion-training-insights:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        insights: 'Error generating insights. Please try again.'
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
