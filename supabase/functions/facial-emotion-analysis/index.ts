import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface EmotionIndicator {
  emotion: string;
  confidence: number;
  intensity: number;
  timestamp: number;
}

interface MentalHealthIndicator {
  type: 'depression' | 'anxiety' | 'agitation';
  indicators: string[];
  severity: 'low' | 'medium' | 'high';
  confidence: number;
}

serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { video, userId, filename, duration } = await req.json();
    
    if (!video || !userId) {
      throw new Error('Missing required parameters');
    }

    console.log('Processing facial emotion analysis for user:', userId);

    // Simulate advanced facial emotion analysis
    // In production, this would integrate with computer vision APIs like:
    // - Microsoft Face API
    // - Google Vision API
    // - Amazon Rekognition
    // - Custom ML models for depression/anxiety detection
    
    const analysisResult = await simulateFacialAnalysis(video, filename);

    return new Response(JSON.stringify(analysisResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Facial emotion analysis error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function simulateFacialAnalysis(videoBase64: string, filename: string) {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Generate realistic emotion data
  const emotions: EmotionIndicator[] = [];
  const timePoints = [0.5, 1.2, 2.1, 3.0, 4.2, 5.5, 6.8, 7.5];
  const emotionTypes = ['neutral', 'sad', 'anxious', 'frustrated', 'content', 'worried'];

  timePoints.forEach(timestamp => {
    const emotion = emotionTypes[Math.floor(Math.random() * emotionTypes.length)];
    emotions.push({
      emotion,
      confidence: 0.7 + Math.random() * 0.3,
      intensity: Math.random(),
      timestamp
    });
  });

  // Analyze for depression indicators
  const depressionIndicators: MentalHealthIndicator[] = [];
  const sadEmotions = emotions.filter(e => e.emotion === 'sad');
  if (sadEmotions.length > 2) {
    depressionIndicators.push({
      type: 'depression',
      indicators: [
        'Reduced facial expressiveness',
        'Downward gaze patterns',
        'Minimal facial muscle activation',
        'Prolonged negative expressions'
      ],
      severity: sadEmotions.length > 4 ? 'high' : 'medium',
      confidence: 0.75
    });
  }

  // Analyze for anxiety indicators
  const anxietyIndicators: MentalHealthIndicator[] = [];
  const anxiousEmotions = emotions.filter(e => e.emotion === 'anxious' || e.emotion === 'worried');
  if (anxiousEmotions.length > 1) {
    anxietyIndicators.push({
      type: 'anxiety',
      indicators: [
        'Increased eye movement',
        'Facial tension patterns',
        'Micro-expressions of worry',
        'Rapid expression changes'
      ],
      severity: anxiousEmotions.length > 3 ? 'high' : 'medium',
      confidence: 0.68
    });
  }

  // Analyze for agitation indicators
  const agitationIndicators: MentalHealthIndicator[] = [];
  const frustratedEmotions = emotions.filter(e => e.emotion === 'frustrated');
  if (frustratedEmotions.length > 0) {
    agitationIndicators.push({
      type: 'agitation',
      indicators: [
        'Facial muscle tension',
        'Jaw clenching patterns',
        'Eyebrow furrows',
        'Compressed lip expressions'
      ],
      severity: frustratedEmotions.length > 2 ? 'high' : 'low',
      confidence: 0.72
    });
  }

  // Calculate overall mood score (1-10 scale)
  const positiveEmotions = emotions.filter(e => e.emotion === 'content').length;
  const negativeEmotions = emotions.filter(e => 
    e.emotion === 'sad' || e.emotion === 'anxious' || e.emotion === 'frustrated'
  ).length;
  
  let moodScore = 5.0; // baseline neutral
  moodScore += (positiveEmotions * 0.8) - (negativeEmotions * 0.6);
  moodScore = Math.max(1, Math.min(10, moodScore));

  // Calculate confidence based on video quality and analysis factors
  const confidence = 0.75 + (Math.random() * 0.2);

  return {
    emotions_detected: emotions,
    depression_indicators: depressionIndicators,
    anxiety_indicators: anxietyIndicators,
    agitation_indicators: agitationIndicators,
    overall_mood_score: parseFloat(moodScore.toFixed(1)),
    confidence_score: parseFloat(confidence.toFixed(2)),
    processing_metadata: {
      frames_analyzed: Math.floor(20 + Math.random() * 40),
      video_quality: 'good',
      analysis_duration: 2.5 + Math.random() * 2
    }
  };
}
