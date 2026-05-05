import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // --- AUTH CHECK ---
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: { autoRefreshToken: false, persistSession: false },
        global: { headers: { Authorization: authHeader } }
      }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    // --- END AUTH CHECK ---

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { action, ticket, query } = await req.json();

    let systemPrompt = "";
    let userPrompt = "";
    let tools: any[] | undefined;
    let toolChoice: any | undefined;

    switch (action) {
      case "classify": {
        systemPrompt = `You are an AI ticket classification engine for a healthcare technology platform (SmartForeCura). Analyze the ticket and classify it. The platform includes: Web/Mobile apps, APIs, Cloud infrastructure, Device networks, AI modules (Biomarkers, ECG, Cognitive, Dermatology, Imaging, etc.), and operational workflows.`;
        userPrompt = `Classify this support ticket:\n\nTitle: ${ticket.title}\nDescription: ${ticket.description}\nModule: ${ticket.lovable_module || "Not specified"}\nIssue Type: ${ticket.issue_type || "Not specified"}`;
        tools = [
          {
            type: "function",
            function: {
              name: "classify_ticket",
              description: "Classify the support ticket",
              parameters: {
                type: "object",
                properties: {
                  category: {
                    type: "string",
                    enum: [
                      "technical_issue", "application_bug", "api_failure",
                      "infrastructure_incident", "device_connectivity",
                      "integration_failure", "account_issue", "billing_issue",
                      "security_incident", "compliance_issue",
                      "feature_request", "operational_request",
                    ],
                  },
                  priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
                  assigned_team: {
                    type: "string",
                    enum: [
                      "customer_success", "technical_support",
                      "infrastructure", "engineering",
                      "product", "compliance", "security",
                    ],
                  },
                  confidence: { type: "number" },
                  reasoning: { type: "string" },
                },
                required: ["category", "priority", "assigned_team", "confidence", "reasoning"],
                additionalProperties: false,
              },
            },
          },
        ];
        toolChoice = { type: "function", function: { name: "classify_ticket" } };
        break;
      }

      case "triage": {
        systemPrompt = `You are an AI triage agent for SmartForeCura healthcare platform. Analyze the ticket and provide: a concise problem summary, probable root causes, suggested troubleshooting steps, and an escalation recommendation. Be specific and actionable. This is a HIPAA/PDPA-compliant environment — do not reference patient data.`;
        userPrompt = `Triage this ticket:\n\nTitle: ${ticket.title}\nDescription: ${ticket.description}\nCategory: ${ticket.category || "unclassified"}\nPriority: ${ticket.priority}\nModule: ${ticket.lovable_module || "N/A"}\nEnvironment: ${ticket.environment || "production"}`;
        tools = [
          {
            type: "function",
            function: {
              name: "triage_ticket",
              description: "Provide triage analysis for the ticket",
              parameters: {
                type: "object",
                properties: {
                  summary: { type: "string" },
                  probable_causes: { type: "array", items: { type: "string" } },
                  troubleshooting_steps: { type: "array", items: { type: "string" } },
                  escalation_recommendation: { type: "string", enum: ["none", "level_2", "level_3", "level_4"] },
                  can_auto_resolve: { type: "boolean" },
                  auto_resolution_steps: { type: "array", items: { type: "string" } },
                },
                required: ["summary", "probable_causes", "troubleshooting_steps", "escalation_recommendation", "can_auto_resolve"],
                additionalProperties: false,
              },
            },
          },
        ];
        toolChoice = { type: "function", function: { name: "triage_ticket" } };
        break;
      }

      case "suggest_resolution": {
        systemPrompt = `You are an autonomous resolution agent for SmartForeCura. Suggest resolution steps for common issues. Be specific and actionable. Only suggest safe, reversible actions.`;
        userPrompt = `Suggest resolution for:\n\nTitle: ${ticket.title}\nDescription: ${ticket.description}\nCategory: ${ticket.category}`;
        tools = [
          {
            type: "function",
            function: {
              name: "suggest_resolution",
              description: "Suggest automated resolution steps",
              parameters: {
                type: "object",
                properties: {
                  can_auto_resolve: { type: "boolean" },
                  resolution_steps: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        step: { type: "string" },
                        is_automated: { type: "boolean" },
                        risk_level: { type: "string", enum: ["low", "medium", "high"] },
                      },
                      required: ["step", "is_automated", "risk_level"],
                      additionalProperties: false,
                    },
                  },
                  estimated_resolution_time: { type: "string" },
                  confidence: { type: "number" },
                },
                required: ["can_auto_resolve", "resolution_steps", "estimated_resolution_time", "confidence"],
                additionalProperties: false,
              },
            },
          },
        ];
        toolChoice = { type: "function", function: { name: "suggest_resolution" } };
        break;
      }

      case "search_kb": {
        systemPrompt = `You are a knowledge base search assistant. Given a query, generate relevant search terms and suggest which knowledge base categories to search.`;
        userPrompt = `Generate search terms for: ${query}`;
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action. Use: classify, triage, suggest_resolution, search_kb" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }

    const body: any = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };

    if (tools) {
      body.tools = tools;
      body.tool_choice = toolChoice;
    }

    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error("AI Gateway error:", response.status);
      return new Response(
        JSON.stringify({ error: "AI service unavailable" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(
        JSON.stringify({ success: true, result }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const content = data.choices?.[0]?.message?.content;
    return new Response(
      JSON.stringify({ success: true, result: content }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Support AI Triage error:", e);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
