import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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
      patientAge = 45,
      patientContext = {},
      numQuestions = 4
    } = await req.json();

    // Build system prompt for generating varied cognitive questions
    const systemPrompt = `You are a clinical neuropsychologist generating unique cognitive assessment questions.
Generate exactly ${numQuestions} questions, one for each domain: memory, attention, language, executive.

Patient Age: ${patientAge}

Requirements:
1. Each question must be UNIQUE and DIFFERENT from standard examples
2. Memory: Create a word list recall with 5 different words (avoid common examples like apple, table)
3. Attention: Create a number sequence reversal with different numbers (5-6 digits)
4. Language: Create a verbal fluency task (different category from animals)
5. Executive: Create a unique problem-solving task

Return questions in the specified JSON format with proper structure.`;

    const userPrompt = `Generate ${numQuestions} unique cognitive assessment questions now.`;

    // Use Lovable AI with structured output via tool calling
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
          { role: "user", content: userPrompt }
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_cognitive_questions",
            description: "Generate unique cognitive assessment questions",
            parameters: {
              type: "object",
              properties: {
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      type: { 
                        type: "string", 
                        enum: ["memory", "attention", "language", "executive"] 
                      },
                      title: { type: "string" },
                      prompt: { type: "string" },
                      expectedKeywords: { 
                        type: "array",
                        items: { type: "string" }
                      },
                      timeLimit: { type: "number" }
                    },
                    required: ["id", "type", "title", "prompt", "expectedKeywords", "timeLimit"]
                  }
                }
              },
              required: ["questions"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_cognitive_questions" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add credits to your workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    
    let questions;
    
    if (toolCall) {
      // Primary path: Tool call returned
      questions = JSON.parse(toolCall.function.arguments).questions;
    } else {
      // Fallback: Try to extract from message content (some models return JSON directly)
      const messageContent = data.choices[0]?.message?.content;
      if (messageContent) {
        console.log("No tool call, attempting to parse message content as JSON");
        try {
          // Try to extract JSON from the message content
          const jsonMatch = messageContent.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            questions = parsed.questions || parsed;
          }
        } catch (parseError) {
          console.error("Failed to parse message content:", parseError);
        }
      }
      
      if (!questions) {
        // Return fallback questions instead of failing
        console.log("Using fallback questions due to AI parsing failure");
        questions = [
          {
            id: `memory-${Date.now()}`,
            type: "memory",
            title: "Word Recall",
            prompt: "Listen to these words and repeat them back: Sunset, Mountain, River, Bridge, Garden",
            expectedKeywords: ["sunset", "mountain", "river", "bridge", "garden"],
            timeLimit: 60
          },
          {
            id: `attention-${Date.now()}`,
            type: "attention",
            title: "Number Reversal",
            prompt: "Say these numbers backwards: 8, 3, 7, 2, 5",
            expectedKeywords: ["5", "2", "7", "3", "8"],
            timeLimit: 30
          },
          {
            id: `language-${Date.now()}`,
            type: "language",
            title: "Category Fluency",
            prompt: "Name as many fruits as you can in 60 seconds.",
            expectedKeywords: ["apple", "banana", "orange", "grape", "mango", "pear", "peach"],
            timeLimit: 60
          },
          {
            id: `executive-${Date.now()}`,
            type: "executive",
            title: "Problem Solving",
            prompt: "If you have 3 apples and give away 1, then receive 4 more, how many do you have?",
            expectedKeywords: ["6", "six"],
            timeLimit: 45
          }
        ];
      }
    }

    return new Response(
      JSON.stringify({ questions }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in cognitive-generate-questions:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
