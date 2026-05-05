import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NudgeRequest {
  agentId: string;
  seniorIds: string[];
  context: string;
  agentPrompt: string;
  agentName: string;
  culturalContext?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Verify authentication
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { agentId, seniorIds, context, agentPrompt, agentName, culturalContext }: NudgeRequest = await req.json();

    // Validate inputs
    if (!agentId || !seniorIds || seniorIds.length === 0 || !context) {
      throw new Error('Missing required fields: agentId, seniorIds, context');
    }

    const results = [];

    // Generate personalized nudge for each senior
    for (const seniorId of seniorIds) {
      try {
        // Fetch senior profile
        const { data: seniorProfile, error: profileError } = await supabaseClient
          .from('senior_patient_profiles')
          .select('*, senior_consent_management!inner(*)')
          .eq('senior_id', seniorId)
          .single();

        if (profileError || !seniorProfile) {
          console.error(`Senior profile not found: ${seniorId}`);
          results.push({
            seniorId,
            success: false,
            error: 'Senior profile not found',
          });
          continue;
        }

        // Build AI prompt with senior context
        const faithContext = seniorProfile.faith ? `The senior's faith is ${seniorProfile.faith}.` : '';
        const culturalNote = culturalContext ? `Cultural context: ${culturalContext}.` : '';
        
        const aiPrompt = `You are ${agentName}, a specialized healthcare AI agent.
        
Agent Purpose: ${agentPrompt}

Senior Profile:
- Name: ${seniorProfile.senior_consent_management?.senior_name || 'Unknown'}
- Age: ${seniorProfile.age || 'Unknown'}
- Gender: ${seniorProfile.gender || 'Unknown'}
${faithContext}
${culturalNote}

Context: ${context}

Generate a personalized, culturally appropriate health nudge message for this senior. The message should be:
- Warm and respectful
- Culturally sensitive
- Action-oriented
- Brief (2-3 sentences maximum)
- Include appropriate greeting if faith-based (e.g., "Assalamualaikum" for Islamic context)

Respond with ONLY the nudge message text, no JSON or markup.`;

        // Call Lovable AI (Google Gemini)
        const aiResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') || '',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: aiPrompt }]
            }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 200,
            },
          }),
        });

        if (!aiResponse.ok) {
          throw new Error(`AI API error: ${aiResponse.statusText}`);
        }

        const aiData = await aiResponse.json();
        const nudgeMessage = aiData.candidates?.[0]?.content?.parts?.[0]?.text || 'Health reminder from your care team.';

        // Create nudge in behavioral_nudges table
        const { data: nudge, error: nudgeError } = await supabaseClient
          .from('behavioral_nudges')
          .insert({
            user_id: seniorId,
            title: `${agentName} - Health Nudge`,
            message: nudgeMessage.trim(),
            nudge_type: 'reminder',
            fogg_prompt_type: 'signal',
            motivation_score: 7,
            ability_score: 8,
            trigger_effectiveness: 8,
            behavioral_model: {
              model: 'agentic_ai',
              agent_id: agentId,
              agent_name: agentName,
              context: context,
              cultural_context: culturalContext || null,
              faith: seniorProfile.faith || null,
            },
            status: 'delivered',
            action_required: 'acknowledge',
          })
          .select()
          .single();

        if (nudgeError) {
          throw nudgeError;
        }

        results.push({
          seniorId,
          success: true,
          nudgeId: nudge.id,
          message: nudgeMessage.trim(),
        });

        console.log(`Nudge sent to senior ${seniorId}: ${nudge.id}`);
      } catch (error) {
        console.error(`Error sending nudge to senior ${seniorId}:`, error);
        results.push({
          seniorId,
          success: false,
          error: error.message,
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        results,
        totalSent: results.filter((r) => r.success).length,
        totalFailed: results.filter((r) => !r.success).length,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in agentic-senior-nudge function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
