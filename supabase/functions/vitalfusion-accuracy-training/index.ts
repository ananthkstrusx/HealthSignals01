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
        `${biomarker}: VPQ ${metrics.vpq.toFixed(3)}, LQI ${metrics.lqi.toFixed(3)}, SNR ${metrics.snr.toFixed(3)}, RMSE ${metrics.rmse.toFixed(2)}, MAE ${metrics.mae.toFixed(2)}, R² ${metrics.r2.toFixed(3)}`
      ).join('\n');
    
    const improvementsText = session.improvements
      .map((imp: any) => 
        `${imp.biomarker}: Accuracy ${imp.before.toFixed(1)}% → ${imp.after.toFixed(1)}% (${imp.improvement > 0 ? '+' : ''}${imp.improvement.toFixed(1)}%)`
      ).join('\n');
    
    const fairnessText = session.fairness
      .map((f: any) => 
        `${f.biomarker}: ${f.fair ? '✓ Fair' : '⚠ Issues detected'} ${f.issues.length > 0 ? '\n  ' + f.issues.join('\n  ') : ''}`
      ).join('\n');
    
    const prompt = `You are an expert ML engineer analyzing VitalFusion biomarker accuracy system with 10-layer enhancement pipeline.

Training Session Summary:
- Training Samples: ${session.trainingSamples.toLocaleString()}
- Validation Samples: ${session.validationSamples.toLocaleString()}
- Duration: ${(session.duration / 1000).toFixed(1)}s
- Layers Applied: ${session.layersApplied.join(', ')}

Quality & Accuracy Metrics:
${metricsText}

Accuracy Improvements:
${improvementsText}

Fairness Assessment (ΔR² < 0.1, ΔMAE < 10%):
${fairnessText}

10-Layer Pipeline Context:
- Layer 2: rPPG Quality (VPQ, LQI, SNR with rescan triggers)
- Layer 3: Enhanced Face Features (Fitzpatrick, microcirculation, morphology)
- Layer 4: Multi-Branch Neural Network (waveform + stats + features + context)
- Layer 5: Advanced Calibration (α, β, γ corrections + EMA smoothing)
- Layer 6: Demographic Modeling (age, BMI, ethnicity, gender, perfusion, skin type)
- Layer 7: Device Adaptation (sensor sensitivity, color calibration, noise floor)
- Layer 8: Ensemble Methods (neural + spectral + statistical fusion)
- Layer 9: Longitudinal Personalization (individual baseline corrections)
- Layer 10: Clinical Validation (rolling RMSE, stratified metrics, fairness audits)

Provide a concise, clinical analysis covering:
1. Overall quality metrics and signal reliability
2. Accuracy performance (RMSE, MAE, R²) and clinical readiness
3. Fairness assessment - any population disparities detected?
4. Which biomarkers achieved clinical-grade accuracy (R² > 0.90, MAE < 5%)?
5. Layer-specific insights - which layers contributed most to improvements?
6. Recommendations for further optimization
7. Rescan rate and quality thresholds effectiveness

Keep the response professional, focused on clinical accuracy and fairness, and actionable for a medical AI system.`;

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
            content: 'You are an expert medical AI and ML engineer specializing in biomarker estimation, clinical validation, and fairness auditing. Provide clear, clinically-focused insights.' 
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1200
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
    console.error('Error in vitalfusion-accuracy-training:', error);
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
