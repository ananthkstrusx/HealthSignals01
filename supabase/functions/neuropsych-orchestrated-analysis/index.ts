import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, modalityData, analysisType } = await req.json();
    
    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Fetch user's LLM configurations
    const { data: configs, error: configError } = await supabase
      .from('neuropsych_llm_configs')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (configError) {
      console.error('Error fetching configs:', configError);
    }

    // Create config map
    const configMap: Record<string, any> = {};
    configs?.forEach(config => {
      configMap[config.model_type] = config;
    });

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Orchestrate based on analysis type
    let analysisResults: any = {};

    // Step 1: MedAlpaca - Clinical Empathy Core
    if (configMap.medalpaca) {
      const medalpacaPrompt = `${modalityData.clinicalContext || ''}
      
Analyze the following neuropsychiatric data and provide empathetic clinical triage:
${JSON.stringify(modalityData, null, 2)}`;

      const medalpacaResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: configMap.medalpaca.system_prompt },
            { role: 'user', content: medalpacaPrompt }
          ],
          temperature: configMap.medalpaca.temperature,
          max_tokens: configMap.medalpaca.max_tokens
        }),
      });

      if (medalpacaResponse.ok) {
        const data = await medalpacaResponse.json();
        analysisResults.clinical_triage = data.choices[0].message.content;
      }
    }

    // Step 2: Phi-4 - Cognitive Drift & Reasoning
    if (configMap.phi4 && modalityData.historicalData) {
      const phi4Prompt = `Historical assessment data:
${JSON.stringify(modalityData.historicalData, null, 2)}

Current assessment:
${JSON.stringify(modalityData.currentAssessment, null, 2)}

Analyze cognitive trends and behavioral drift over time.`;

      const phi4Response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: configMap.phi4.system_prompt },
            { role: 'user', content: phi4Prompt }
          ],
          temperature: configMap.phi4.temperature,
          max_tokens: configMap.phi4.max_tokens
        }),
      });

      if (phi4Response.ok) {
        const data = await phi4Response.json();
        analysisResults.cognitive_drift = data.choices[0].message.content;
      }
    }

    // Step 3: Gemma - Multilingual Mood Nudging
    if (configMap.gemma) {
      const gemmaPrompt = `Patient context: ${modalityData.culturalContext || 'Not specified'}
Language preference: ${modalityData.languagePreference || 'English'}

Emotional state: ${JSON.stringify(modalityData.emotionalState, null, 2)}

Provide culturally adaptive affirmations and engagement guidance.`;

      const gemmaResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: configMap.gemma.system_prompt },
            { role: 'user', content: gemmaPrompt }
          ],
          temperature: configMap.gemma.temperature,
          max_tokens: configMap.gemma.max_tokens
        }),
      });

      if (gemmaResponse.ok) {
        const data = await gemmaResponse.json();
        analysisResults.emotional_guidance = data.choices[0].message.content;
      }
    }

    // Step 4: Med-Flamingo - Visual-Affective Biomarkers
    if (configMap.medflamingo && modalityData.visualData) {
      const medflamingoPrompt = `Facial expression data: ${JSON.stringify(modalityData.visualData.facial, null, 2)}
rPPG signals: ${JSON.stringify(modalityData.visualData.rppg, null, 2)}
Posture: ${JSON.stringify(modalityData.visualData.posture, null, 2)}

Interpret emotional state from multimodal visual biomarkers.`;

      const medflamingoResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: configMap.medflamingo.system_prompt },
            { role: 'user', content: medflamingoPrompt }
          ],
          temperature: configMap.medflamingo.temperature,
          max_tokens: configMap.medflamingo.max_tokens
        }),
      });

      if (medflamingoResponse.ok) {
        const data = await medflamingoResponse.json();
        analysisResults.visual_biomarkers = data.choices[0].message.content;
      }
    }

    // Final synthesis
    const synthesisPrompt = `Synthesize the following neuropsychiatric analysis components into a unified clinical summary:

Clinical Triage: ${analysisResults.clinical_triage || 'N/A'}

Cognitive Drift Analysis: ${analysisResults.cognitive_drift || 'N/A'}

Emotional Guidance: ${analysisResults.emotional_guidance || 'N/A'}

Visual Biomarkers: ${analysisResults.visual_biomarkers || 'N/A'}

Provide:
1. Unified Clinical Summary
2. Key Findings and Alerts
3. Recommended Actions
4. Patient-Friendly Summary`;

    const synthesisResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are a neuropsychiatric synthesis engine. Create unified, actionable clinical summaries from multi-model analysis.' 
          },
          { role: 'user', content: synthesisPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2048
      }),
    });

    if (!synthesisResponse.ok) {
      throw new Error('Synthesis failed');
    }

    const synthesisData = await synthesisResponse.json();
    const finalSummary = synthesisData.choices[0].message.content;

    return new Response(
      JSON.stringify({ 
        success: true,
        componentAnalysis: analysisResults,
        unifiedSummary: finalSummary,
        configsUsed: Object.keys(configMap)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Orchestration Error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
