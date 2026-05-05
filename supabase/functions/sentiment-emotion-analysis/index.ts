
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface EmotionResult {
  emotion: string;
  confidence: number;
}

interface SentimentResult {
  label: string;
  score: number;
  confidence: number;
}

serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, inputType, userId } = await req.json();
    
    if (!text || typeof text !== 'string') {
      throw new Error('Valid text input is required');
    }

    console.log('Processing sentiment/emotion analysis for:', { inputType, userId, textLength: text.length });

    // Call Hugging Face API for sentiment analysis
    const sentimentResponse = await fetch(
      'https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${Deno.env.get('HUGGING_FACE_ACCESS_TOKEN')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
      }
    );

    if (!sentimentResponse.ok) {
      throw new Error(`Sentiment analysis API error: ${sentimentResponse.status}`);
    }

    const sentimentData = await sentimentResponse.json();
    
    // Process sentiment results
    const sentimentScores = sentimentData[0] || [];
    const sentimentMapping: Record<string, { label: string; score: number }> = {
      'LABEL_0': { label: 'negative', score: -1 },
      'LABEL_1': { label: 'neutral', score: 0 },
      'LABEL_2': { label: 'positive', score: 1 }
    };

    let bestSentiment = { label: 'neutral', score: 0, confidence: 0 };
    let maxConfidence = 0;

    for (const result of sentimentScores) {
      if (result.score > maxConfidence) {
        maxConfidence = result.score;
        const mapped = sentimentMapping[result.label] || { label: 'neutral', score: 0 };
        bestSentiment = {
          label: mapped.label,
          score: mapped.score * result.score, // Weight score by confidence
          confidence: result.score
        };
      }
    }

    // Call Hugging Face API for emotion detection
    const emotionResponse = await fetch(
      'https://api-inference.huggingface.co/models/j-hartmann/emotion-english-distilroberta-base',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${Deno.env.get('HUGGING_FACE_ACCESS_TOKEN')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
      }
    );

    if (!emotionResponse.ok) {
      throw new Error(`Emotion analysis API error: ${emotionResponse.status}`);
    }

    const emotionData = await emotionResponse.json();
    
    // Process emotion results
    const emotions: EmotionResult[] = (emotionData[0] || [])
      .map((result: any) => ({
        emotion: result.label.toLowerCase(),
        confidence: result.score
      }))
      .sort((a: EmotionResult, b: EmotionResult) => b.confidence - a.confidence)
      .slice(0, 5); // Top 5 emotions

    const response = {
      sentiment: bestSentiment,
      emotions: emotions,
      metadata: {
        inputType,
        textLength: text.length,
        timestamp: new Date().toISOString(),
        modelVersions: {
          sentiment: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
          emotion: 'j-hartmann/emotion-english-distilroberta-base'
        }
      }
    };

    console.log('Analysis completed:', {
      sentiment: bestSentiment.label,
      confidence: bestSentiment.confidence,
      topEmotion: emotions[0]?.emotion,
      emotionConfidence: emotions[0]?.confidence
    });

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error("Sentiment/Emotion analysis error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
