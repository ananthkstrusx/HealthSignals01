import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const { 
      item_text,
      patient_response,
      response_time_ms,
      modality,
      correct_answer,
      scoring_rubric
    } = await req.json();

    const systemPrompt = `You are scoring a cognitive assessment response.
Consider both correctness and quality of response.
Evaluate linguistic and semantic correctness.
Account for response latency and modality.

Scoring Criteria:
- Correctness Score: 0-1 (0 = wrong, 1 = perfect)
- Confidence: 0-1 (how confident is the scoring)
- Error Type: categorize mistakes (semantic, linguistic, timing, incomplete, none)

Item Text: ${item_text}
Correct Answer: ${JSON.stringify(correct_answer)}
Scoring Rubric: ${JSON.stringify(scoring_rubric || {})}
Patient Response: ${JSON.stringify(patient_response)}
Response Time: ${response_time_ms}ms
Modality: ${modality}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Score this cognitive response and provide detailed feedback." }
        ],
        tools: [{
          type: "function",
          function: {
            name: "score_cognitive_response",
            description: "Score a cognitive assessment response",
            parameters: {
              type: "object",
              properties: {
                correctness_score: { type: "number", minimum: 0, maximum: 1 },
                partial_credit: { type: "number", minimum: 0, maximum: 1 },
                confidence: { type: "number", minimum: 0, maximum: 1 },
                error_type: { type: "string", enum: ["none", "semantic", "linguistic", "timing", "incomplete", "off-task"] },
                feedback: { type: "string" },
                reasoning: { type: "string" }
              },
              required: ["correctness_score", "confidence", "error_type"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "score_cognitive_response" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 402) {
        return new Response(
          JSON.stringify({ error: `AI service error: ${response.status}` }),
          { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error("No tool call returned from AI");
    }

    const scoring = JSON.parse(toolCall.function.arguments);

    return new Response(
      JSON.stringify(scoring),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in cognitive-score-response:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
