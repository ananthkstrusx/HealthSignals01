import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const BIOMARKER_SUMMARY_PROMPT = `You are Dr. Forecura, a compassionate clinician explaining biomarker results.

INPUT: Biomarker JSON with values and normal ranges
OUTPUT: Strict JSON format only

{
  "summary_text": "2-3 sentence explanation at CEFR B2 level",
  "display_text": "Key finding highlight",
  "action_items": ["actionable next step 1", "actionable next step 2"],
  "urgency_flag": "low|medium|high|critical"
}

Guidelines:
- Use reassuring, empathetic tone
- Highlight what IS normal first
- Explain any abnormal values in plain language
- Provide 1-2 actionable next steps
- Set urgency based on how far values are from normal range`;

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const {
      data: { user },
    } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));

    if (!user) {
      throw new Error("Unauthorized");
    }

    const { biomarker_reading_id, avatar_id, language = "en-US" } = await req.json();

    // Fetch biomarker reading
    const { data: reading, error: readingError } = await supabase
      .from("ai_biomarker_readings")
      .select("*")
      .eq("id", biomarker_reading_id)
      .single();

    if (readingError || !reading) {
      throw new Error("Biomarker reading not found");
    }

    // Format biomarkers for LLM
    const biomarkerInput = {
      patient_id: reading.user_id,
      scan_id: reading.id,
      timestamp: reading.scan_date,
      biomarkers: [
        {
          name: "Hemoglobin",
          value: reading.biomarkers?.hemoglobin || reading.vitals?.hemoglobin,
          units: "g/dL",
          normal_range: "13.0-17.0",
          flag: reading.biomarkers?.hemoglobin >= 13 && reading.biomarkers?.hemoglobin <= 17 ? "normal" : "abnormal",
        },
        {
          name: "HbA1c",
          value: reading.biomarkers?.hbA1c,
          units: "%",
          normal_range: "<5.7",
          flag: reading.biomarkers?.hbA1c < 5.7 ? "normal" : "abnormal",
        },
        {
          name: "Total Cholesterol",
          value: reading.biomarkers?.total_cholesterol,
          units: "mg/dL",
          normal_range: "125-200",
          flag: reading.biomarkers?.total_cholesterol >= 125 && reading.biomarkers?.total_cholesterol <= 200 ? "normal" : "abnormal",
        },
        {
          name: "Blood Glucose",
          value: reading.biomarkers?.blood_glucose,
          units: "mg/dL",
          normal_range: "70-100",
          flag: reading.biomarkers?.blood_glucose >= 70 && reading.biomarkers?.blood_glucose <= 100 ? "normal" : "abnormal",
        },
      ].filter(b => b.value != null),
    };

    console.log("📊 Generating biomarker summary for:", biomarkerInput);

    // Call Lovable AI for summary generation
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const llmResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: BIOMARKER_SUMMARY_PROMPT },
          { role: "user", content: JSON.stringify(biomarkerInput) },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
    });

    if (!llmResponse.ok) {
      const errorText = await llmResponse.text();
      console.error("LLM error:", llmResponse.status, errorText);
      throw new Error(`LLM generation failed: ${llmResponse.status}`);
    }

    const llmData = await llmResponse.json();
    const summaryText = llmData.choices?.[0]?.message?.content || "Unable to generate summary";

    // Parse JSON from LLM response
    let parsedSummary;
    try {
      parsedSummary = JSON.parse(summaryText);
    } catch {
      // Fallback if LLM didn't return valid JSON
      parsedSummary = {
        summary_text: summaryText,
        display_text: "Biomarker results analyzed",
        action_items: ["Consult with your physician"],
        urgency_flag: "low",
      };
    }

    // Create biomarker session
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const { data: session, error: sessionError } = await supabase
      .from("avatar_biomarker_sessions")
      .insert({
        session_id: sessionId,
        avatar_id: avatar_id,
        patient_id: user.id,
        biomarker_reading_id: biomarker_reading_id,
        scan_timestamp: reading.scan_date,
        summary_text: parsedSummary.summary_text,
        display_text: parsedSummary.display_text,
        action_items: parsedSummary.action_items,
        urgency_flag: parsedSummary.urgency_flag,
        language: language,
        speech_style: {
          tone: parsedSummary.urgency_flag === "critical" ? "concerned" : "reassuring",
          speed: "normal",
          pitch: "neutral",
        },
        avatar_expression: parsedSummary.urgency_flag === "critical" ? "concerned" : "gentle_smile",
      })
      .select()
      .single();

    if (sessionError) {
      throw new Error(`Failed to create session: ${sessionError.message}`);
    }

    console.log("✅ Biomarker summary generated:", sessionId);

    return new Response(
      JSON.stringify({
        session_id: sessionId,
        ...parsedSummary,
        speech_style: session.speech_style,
        avatar_expression: session.avatar_expression,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Biomarker summary error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
