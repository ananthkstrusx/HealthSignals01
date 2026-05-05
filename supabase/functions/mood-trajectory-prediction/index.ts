import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface MoodData {
  date: string;
  mood_score: number;
  energy_level: number;
  stress_level: number;
}

interface EventData {
  date: string;
  event_type: string;
  impact_on_mood: number;
}

serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { moodData, events, predictionDays = 7 } = await req.json();
    
    console.log('Processing mood trajectory prediction with', moodData.length, 'mood entries');

    // Simple trend analysis and prediction
    const predictions = generateMoodPredictions(moodData as MoodData[], events as EventData[], predictionDays);
    const trendDirection = calculateTrendDirection(moodData as MoodData[]);

    return new Response(JSON.stringify({
      predictions,
      trend_direction: trendDirection,
      confidence: calculateOverallConfidence(moodData as MoodData[])
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Mood trajectory prediction error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : String(error),
        predictions: [],
        trend_direction: 'unknown'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function generateMoodPredictions(moodData: MoodData[], events: EventData[], days: number) {
  if (moodData.length < 3) return [];

  const recentMoods = moodData.slice(-7).map(m => m.mood_score);
  const avgMood = recentMoods.reduce((a, b) => a + b) / recentMoods.length;
  const trend = calculateLinearTrend(recentMoods);
  
  const predictions = [];
  
  for (let i = 1; i <= days; i++) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + i);
    
    // Base prediction on trend
    let predictedMood = avgMood + (trend * i * 0.1);
    
    // Add some variance based on historical data
    const variance = calculateVariance(recentMoods);
    const randomFactor = (Math.random() - 0.5) * variance * 0.3;
    predictedMood += randomFactor;
    
    // Clamp to valid range
    predictedMood = Math.max(1, Math.min(10, predictedMood));
    
    // Calculate confidence (decreases with distance)
    const confidence = Math.max(0.3, 0.9 - (i * 0.1));
    
    // Determine risk factors
    const risks = [];
    if (predictedMood < 4) risks.push('low_mood_predicted');
    if (trend < -0.5) risks.push('declining_trend');
    
    // Generate recommendations
    const recommendations = [];
    if (predictedMood < 5) {
      recommendations.push('Consider mood-boosting activities');
      recommendations.push('Reach out to support network');
    } else {
      recommendations.push('Maintain current positive routine');
    }

    predictions.push({
      date: futureDate.toISOString().split('T')[0],
      mood: Math.round(predictedMood * 10) / 10,
      confidence,
      trend: trend > 0.2 ? 'improving' : trend < -0.2 ? 'declining' : 'stable',
      factors: {
        base_mood: avgMood,
        trend_influence: trend * i * 0.1,
        variance_factor: randomFactor
      },
      risks,
      recommendations
    });
  }
  
  return predictions;
}

function calculateLinearTrend(values: number[]): number {
  if (values.length < 2) return 0;
  
  const n = values.length;
  const xSum = Array.from({length: n}, (_, i) => i).reduce((a, b) => a + b, 0);
  const ySum = values.reduce((a, b) => a + b, 0);
  const xySum = values.reduce((sum, y, x) => sum + x * y, 0);
  const xxSum = Array.from({length: n}, (_, i) => i * i).reduce((a, b) => a + b, 0);
  
  const slope = (n * xySum - xSum * ySum) / (n * xxSum - xSum * xSum);
  return isNaN(slope) ? 0 : slope;
}

function calculateVariance(values: number[]): number {
  if (values.length < 2) return 0;
  
  const mean = values.reduce((a, b) => a + b) / values.length;
  const squareDiffs = values.map(value => Math.pow(value - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b) / squareDiffs.length;
  
  return Math.sqrt(avgSquareDiff);
}

function calculateTrendDirection(moodData: MoodData[]): string {
  if (moodData.length < 3) return 'unknown';
  
  const recentMoods = moodData.slice(-5).map(m => m.mood_score);
  const trend = calculateLinearTrend(recentMoods);
  
  if (trend > 0.3) return 'improving';
  if (trend < -0.3) return 'declining';
  return 'stable';
}

function calculateOverallConfidence(moodData: MoodData[]): number {
  // Confidence based on amount of data and consistency
  const dataPoints = moodData.length;
  const baseConfidence = Math.min(0.9, dataPoints / 10);
  
  if (dataPoints < 3) return 0.3;
  
  // Reduce confidence if data is highly variable
  const recentMoods = moodData.slice(-7).map(m => m.mood_score);
  const variance = calculateVariance(recentMoods);
  const variancePenalty = Math.min(0.3, variance / 10);
  
  return Math.max(0.3, baseConfidence - variancePenalty);
}
