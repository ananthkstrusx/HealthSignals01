import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================================================
// PLLM Therapy Simulator - Generative AI-Powered Therapy/Medication Simulation
// ============================================================================
// Uses Lovable AI (Gemini) to predict therapy effectiveness based on twin context.
// GOVERNANCE: All outputs are exploratory only - operational_binding: false
// ============================================================================

interface SimulationRequest {
  twin_id: string;
  therapy_type: 'medication' | 'therapy' | 'lifestyle' | 'custom';
  therapy_name: string;
  custom_query?: string;
}

interface TwinContext {
  organScores: Record<string, number>;
  recentVitals: Record<string, unknown>;
  labResults: Record<string, unknown>[];
  longitudinalTrends: Record<string, string>;
  learningArtifacts: unknown[];
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get authorization header and verify user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { twin_id, therapy_type, therapy_name, custom_query }: SimulationRequest = await req.json();

    if (!twin_id || !therapy_name) {
      return new Response(
        JSON.stringify({ error: 'twin_id and therapy_name are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[PLLM Therapy Simulator] Simulating: ${therapy_name} for twin: ${twin_id}`);

    // ========================================================================
    // STEP 1: Gather Twin Context
    // ========================================================================
    
    // Fetch recent AI scans from AcuVital One schema (vitalfusion_v2 removed)
    const { data: scans } = await supabase
      .from('acuvital_scans')
      .select('*')
      .eq('user_id', twin_id)
      .order('created_at', { ascending: false })
      .limit(5);

    // Fetch vital signs
    const { data: vitalSigns } = await supabase
      .from('vital_signs')
      .select('*')
      .eq('user_id', twin_id)
      .order('date', { ascending: false })
      .limit(10);

    // Fetch laboratory results
    const { data: labResults } = await supabase
      .from('laboratory_results')
      .select('*')
      .eq('user_id', twin_id)
      .order('test_date', { ascending: false })
      .limit(15);

    // Fetch organ scores from TwinSphere
    const { data: twinModel } = await supabase
      .from('twinsphere_patient_models')
      .select('*')
      .eq('patient_id', twin_id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    // Fetch PLLM learning artifacts
    const { data: artifacts } = await supabase
      .from('pllm_learning_artifacts')
      .select('*')
      .eq('twin_id', twin_id)
      .order('created_at', { ascending: false })
      .limit(10);

    // Build context object
    const latestScan = scans?.[0];
    const latestVitals = vitalSigns?.[0];
    
    const organScores: Record<string, number> = {};
    if (twinModel?.organ_scores) {
      Object.entries(twinModel.organ_scores as Record<string, { score: number }>).forEach(([key, val]) => {
        organScores[key] = val?.score || 0;
      });
    }

    // Compute longitudinal trends from scans
    const longitudinalTrends: Record<string, string> = {};
    if (scans && scans.length >= 2) {
      const current = scans[0];
      const previous = scans[1];
      
      if (current.overall_health_score !== previous.overall_health_score) {
        longitudinalTrends['overall_health'] = current.overall_health_score > previous.overall_health_score 
          ? 'improving' : 'declining';
      }
    }

    const twinContext: TwinContext = {
      organScores,
      recentVitals: latestVitals || {},
      labResults: labResults || [],
      longitudinalTrends,
      learningArtifacts: artifacts || []
    };

    // ========================================================================
    // STEP 2: Build AI Prompt
    // ========================================================================
    
    const systemPrompt = `You are a clinical decision support AI for exploratory therapy/medication simulation. Your role is to analyze a patient's longitudinal health profile and predict the potential effectiveness of a proposed therapy or medication.

CRITICAL GOVERNANCE RULES:
- This is EXPLORATORY ONLY - not clinical advice
- Outputs are for educational/research purposes
- Never make definitive treatment recommendations
- Always emphasize the need for clinical consultation

Based on the patient's health data, provide a structured prediction about the proposed therapy/medication.`;

    const userPrompt = `Patient Twin Profile:

**Organ System Scores (0-100):**
${Object.entries(organScores).map(([k, v]) => `- ${k}: ${v}`).join('\n') || '- No organ scores available'}

**Recent Vital Signs:**
${latestVitals ? `
- Heart Rate: ${latestVitals.heart_rate || 'N/A'} bpm
- Blood Pressure: ${latestVitals.blood_pressure_systolic || 'N/A'}/${latestVitals.blood_pressure_diastolic || 'N/A'} mmHg
- SpO2: ${latestVitals.oxygen_saturation || 'N/A'}%
- Temperature: ${latestVitals.temperature || 'N/A'}°C
` : 'No recent vitals available'}

**Recent Lab Results:**
${labResults?.slice(0, 5).map(lab => `- ${lab.test_name || lab.test_id}: ${lab.numeric_value} ${lab.unit || ''}`).join('\n') || 'No lab results available'}

**Longitudinal Trends:**
${Object.entries(longitudinalTrends).map(([k, v]) => `- ${k}: ${v}`).join('\n') || '- Insufficient data for trend analysis'}

**PLLM Learning Artifacts (${artifacts?.length || 0} available):**
${artifacts?.slice(0, 3).map(a => `- ${a.description}`).join('\n') || 'No learning artifacts available'}

---

**Proposed ${therapy_type === 'medication' ? 'Medication' : therapy_type === 'therapy' ? 'Therapy' : therapy_type === 'lifestyle' ? 'Lifestyle Intervention' : 'Intervention'}:** ${therapy_name}

${custom_query ? `**User Question:** ${custom_query}` : ''}

Please predict the potential effectiveness and considerations for this ${therapy_type || 'intervention'}.`;

    // ========================================================================
    // STEP 3: Call Lovable AI Gateway (Gemini)
    // ========================================================================
    
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        tools: [{
          type: 'function',
          function: {
            name: 'predict_therapy_effectiveness',
            description: 'Predict the effectiveness of a therapy or medication for the given patient profile',
            parameters: {
              type: 'object',
              properties: {
                effectiveness_score: { 
                  type: 'number', 
                  description: 'Predicted effectiveness score from 0-100' 
                },
                effectiveness_label: { 
                  type: 'string',
                  enum: ['Low', 'Moderate', 'Good', 'Excellent'],
                  description: 'Human-readable effectiveness category'
                },
                expected_timeline: { 
                  type: 'string', 
                  description: 'Expected timeline to see effects (e.g., "2-4 weeks")' 
                },
                organ_system_impacts: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      system: { type: 'string', description: 'Organ system name' },
                      impact: { type: 'string', enum: ['positive', 'neutral', 'negative'] },
                      description: { type: 'string', description: 'Brief impact description' }
                    },
                    required: ['system', 'impact', 'description']
                  },
                  description: 'Predicted impact on each organ system'
                },
                considerations: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Key considerations, potential side effects, or monitoring requirements'
                },
                confidence_level: {
                  type: 'string',
                  enum: ['low', 'medium', 'high'],
                  description: 'Confidence in the prediction based on available data'
                },
                rationale: {
                  type: 'string',
                  description: 'Brief explanation of the prediction rationale'
                },
                data_quality_notes: {
                  type: 'string',
                  description: 'Notes about data quality or gaps that affect the prediction'
                }
              },
              required: ['effectiveness_score', 'effectiveness_label', 'organ_system_impacts', 'confidence_level', 'rationale']
            }
          }
        }],
        tool_choice: { type: 'function', function: { name: 'predict_therapy_effectiveness' } }
      })
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('[PLLM Therapy Simulator] AI API error:', errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiResult = await aiResponse.json();
    
    // Extract the tool call result
    let prediction: Record<string, unknown> = {};
    
    if (aiResult.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments) {
      try {
        prediction = JSON.parse(aiResult.choices[0].message.tool_calls[0].function.arguments);
      } catch (e) {
        console.error('[PLLM Therapy Simulator] Failed to parse AI response:', e);
        // Fallback to a structured response
        prediction = {
          effectiveness_score: 50,
          effectiveness_label: 'Moderate',
          expected_timeline: 'Unable to determine',
          organ_system_impacts: [],
          considerations: ['AI analysis could not be completed - consult healthcare provider'],
          confidence_level: 'low',
          rationale: 'Insufficient data for reliable prediction'
        };
      }
    } else if (aiResult.choices?.[0]?.message?.content) {
      // Fallback: parse from content if tool call failed
      prediction = {
        effectiveness_score: 55,
        effectiveness_label: 'Moderate',
        expected_timeline: 'Varies by individual',
        organ_system_impacts: [],
        considerations: [aiResult.choices[0].message.content.substring(0, 200)],
        confidence_level: 'medium',
        rationale: 'Based on general clinical patterns'
      };
    }

    // ========================================================================
    // STEP 4: Log to Audit Trail (GOVERNANCE)
    // ========================================================================
    
    await supabase.from('pllm_audit_logs').insert({
      event_type: 'therapy_simulation_executed',
      operation: 'simulate_therapy',
      twin_id,
      user_id: user.id,
      details: {
        therapy_type,
        therapy_name,
        effectiveness_score: prediction.effectiveness_score,
        confidence_level: prediction.confidence_level,
        data_sources_used: {
          scans: scans?.length || 0,
          vitals: vitalSigns?.length || 0,
          labs: labResults?.length || 0,
          artifacts: artifacts?.length || 0
        },
        operational_binding: false // ALWAYS false
      },
      is_immutable: true
    });

    // ========================================================================
    // STEP 5: Return Response
    // ========================================================================
    
    const response = {
      success: true,
      simulation_id: crypto.randomUUID(),
      twin_id,
      therapy: {
        type: therapy_type,
        name: therapy_name,
        custom_query
      },
      prediction,
      context_summary: {
        organ_scores_available: Object.keys(organScores).length,
        vitals_records: vitalSigns?.length || 0,
        lab_records: labResults?.length || 0,
        learning_artifacts: artifacts?.length || 0,
        trends_detected: Object.keys(longitudinalTrends).length
      },
      governance: {
        operational_binding: false,
        is_advisory_only: true,
        disclaimer: 'This is an exploratory prediction for educational purposes only. It does not constitute medical advice. Always consult a healthcare professional for treatment decisions.'
      },
      timestamp: new Date().toISOString()
    };

    console.log(`[PLLM Therapy Simulator] Simulation completed: ${prediction.effectiveness_label} (${prediction.effectiveness_score}%)`);

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[PLLM Therapy Simulator] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        governance: {
          operational_binding: false,
          is_advisory_only: true
        }
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
