import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, voiceTone = 'warm' } = await req.json();
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    
    if (!GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is not configured");
      throw new Error("GEMINI_API_KEY is not configured");
    }

    // Map voice tones to Gemini voice names
    const voiceMap: Record<string, string> = {
      'warm': 'Kore',           // Warm, friendly voice
      'professional': 'Puck',   // Clear, professional voice
      'friendly': 'Aoede',      // Gentle, friendly voice
      'reassuring': 'Orbit'     // Calm, reassuring voice
    };

    const voiceName = voiceMap[voiceTone] || 'Kore';
    
    // Create a styled prompt for natural delivery
    const styledPrompt = `Say in a ${voiceTone} and empathetic tone: ${text}`;

    console.log("Generating speech with Gemini TTS:", { voiceName, voiceTone, textLength: text.length });

    // Generate speech using Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: styledPrompt
                }
              ]
            }
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceName
                }
              }
            }
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Gemini TTS error:", response.status, errorText);
      
      // Map specific error codes to user-friendly messages
      let errorMessage = "TTS generation failed";
      if (response.status === 401) {
        errorMessage = "Google AI API key invalid or missing";
      } else if (response.status === 429) {
        errorMessage = "Gemini TTS rate limit reached, please wait and try again";
      } else if (response.status === 400) {
        errorMessage = "Invalid request to Gemini TTS";
      }
      
      throw new Error(`${errorMessage}: ${response.status}`);
    }

    const data = await response.json();
    console.log("Gemini TTS response received");

    // Extract the audio data from Gemini response
    const audioData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!audioData) {
      console.error("No audio data in Gemini response:", JSON.stringify(data).substring(0, 500));
      throw new Error("No audio data returned from Gemini TTS");
    }

    // Gemini returns PCM audio data as base64, create a WAV data URI
    const audioUrl = `data:audio/wav;base64,${audioData}`;

    console.log("Speech generation successful, audio length:", audioData.length);

    return new Response(
      JSON.stringify({ audioUrl }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Generate speech error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error",
        code: error instanceof Error && error.message.includes("401") ? "INVALID_API_KEY" :
              error instanceof Error && error.message.includes("429") ? "RATE_LIMIT" :
              "UNKNOWN_ERROR"
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
