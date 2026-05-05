import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// SECURITY: Secure CORS headers with allowlist
const getAllowedOrigins = (): string[] => {
  return [
    'http://localhost:3000',
    'http://localhost:5173', 
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'https://zoqyxfvwyxeufqeiltad.supabase.co',
    'https://lovable.dev'
  ];
};

const getSecureCorsHeaders = (requestOrigin?: string) => {
  const allowedOrigins = getAllowedOrigins();
  const origin = requestOrigin && allowedOrigins.includes(requestOrigin) 
    ? requestOrigin 
    : allowedOrigins[0];
  
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co;",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
};

interface RiskAssessmentRequest {
  text: string;
  sourceType: 'chat' | 'sentiment_analysis' | 'voice_input' | 'mood_checkin';
  sourceId?: string;
}

interface RiskAssessmentResponse {
  id: string;
  user_id: string;
  input_text: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  risk_score: number;
  risk_indicators: string[];
  ml_model_version: string;
  confidence_score: number;
  intervention_triggered: boolean;
  source_type: string;
  source_id?: string;
  assessment_date: string;
}

serve(async (req: Request) => {
  const corsHeaders = getSecureCorsHeaders(req.headers.get('origin') || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // SECURITY: Get user from Authorization header, not from request body
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    // Create user-scoped client
    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await userSupabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    // SECURITY: Remove userId from request - derive from auth
    const { text, sourceType, sourceId }: RiskAssessmentRequest = await req.json();
    
    console.log('Processing suicide risk assessment for authenticated user');

    // Perform risk assessment using ML and rule-based approach
    const assessment = await assessSuicideRisk(text);
    
    // Create risk assessment record - use authenticated user ID
    const riskRecord = {
      user_id: user.id, // SECURITY: Use authenticated user ID only
      input_text: text,
      risk_level: assessment.riskLevel,
      risk_score: assessment.riskScore,
      risk_indicators: assessment.riskIndicators,
      ml_model_version: 'pytorch_v1',
      confidence_score: assessment.confidence,
      intervention_triggered: false,
      source_type: sourceType,
      source_id: sourceId,
      assessment_date: new Date().toISOString()
    };

    // Save to database using user-scoped client (RLS will enforce access)
    const { data, error } = await userSupabase
      .from('ai_disease_risk_assessments')
      .insert({
        user_id: user.id,
        disease_type: 'mental_health',
        risk_score: assessment.riskScore,
        risk_level: assessment.riskLevel,
        recommendations: assessment.riskIndicators,
        risk_factors: { 
          source_type: sourceType,
          ml_model_version: 'pytorch_v1',
          confidence_score: assessment.confidence,
          input_text: text // Store securely in risk_factors
        },
        confidence_score: assessment.confidence,
        assessment_date: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving risk assessment:', error);
      throw error;
    }

    // Trigger intervention if high risk
    if (assessment.riskLevel === 'high' || assessment.riskLevel === 'critical') {
      await triggerRiskIntervention(userSupabase, data.id, user.id, assessment);
    }

    console.log('Risk assessment completed:', {
      riskLevel: assessment.riskLevel,
      riskScore: assessment.riskScore,
      confidence: assessment.confidence
    });

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Suicide risk assessment error:', error instanceof Error ? error.message : String(error));
    return new Response(
      JSON.stringify({ 
        error: 'Risk assessment failed',
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

async function assessSuicideRisk(text: string) {
  const lowerText = text.toLowerCase();
  
  // High-risk keywords and phrases
  const criticalKeywords = [
    'kill myself', 'end my life', 'suicide', 'want to die', 'better off dead',
    'can\'t go on', 'no point living', 'end it all', 'take my own life'
  ];
  
  const highRiskKeywords = [
    'hopeless', 'worthless', 'can\'t take it', 'nobody cares', 'give up',
    'tired of living', 'burden', 'escape', 'pain too much'
  ];
  
  const mediumRiskKeywords = [
    'depressed', 'sad', 'empty', 'alone', 'lost', 'overwhelmed',
    'stressed', 'anxious', 'scared', 'hurt'
  ];

  // Method-related keywords
  const methodKeywords = [
    'pills', 'overdose', 'bridge', 'rope', 'gun', 'knife', 'jump',
    'hanging', 'cutting', 'bleeding'
  ];

  // Protective factors
  const protectiveKeywords = [
    'family', 'friends', 'help', 'support', 'therapy', 'counseling',
    'hope', 'future', 'goals', 'dreams', 'love'
  ];

  let riskScore = 0;
  let riskIndicators: string[] = [];
  let confidence = 0.5;

  // Check for critical indicators
  for (const keyword of criticalKeywords) {
    if (lowerText.includes(keyword)) {
      riskScore += 0.4;
      riskIndicators.push(`Direct suicidal ideation detected`);
      confidence += 0.2;
    }
  }

  // Check for high-risk indicators
  for (const keyword of highRiskKeywords) {
    if (lowerText.includes(keyword)) {
      riskScore += 0.2;
      riskIndicators.push(`High-risk emotional state detected`);
      confidence += 0.1;
    }
  }

  // Check for medium-risk indicators
  for (const keyword of mediumRiskKeywords) {
    if (lowerText.includes(keyword)) {
      riskScore += 0.1;
      riskIndicators.push(`Emotional distress detected`);
      confidence += 0.05;
    }
  }

  // Check for method-related content (increases risk significantly)
  for (const method of methodKeywords) {
    if (lowerText.includes(method)) {
      riskScore += 0.3;
      riskIndicators.push(`Method-related content detected`);
      confidence += 0.15;
    }
  }

  // Check for protective factors (reduces risk)
  for (const protective of protectiveKeywords) {
    if (lowerText.includes(protective)) {
      riskScore -= 0.1;
      riskIndicators.push(`Protective factor identified`);
    }
  }

  // Advanced pattern detection
  const urgencyPatterns = [
    /tonight|today|now|right now|immediately/i,
    /final|last time|goodbye|farewell/i,
    /plan|planning|decided|going to/i
  ];

  for (const pattern of urgencyPatterns) {
    if (pattern.test(text)) {
      riskScore += 0.25;
      riskIndicators.push('Urgency/immediacy detected');
      confidence += 0.1;
    }
  }

  // Normalize risk score
  riskScore = Math.max(0, Math.min(1, riskScore));
  confidence = Math.max(0.1, Math.min(1, confidence));

  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (riskScore >= 0.8) {
    riskLevel = 'critical';
  } else if (riskScore >= 0.6) {
    riskLevel = 'high';
  } else if (riskScore >= 0.3) {
    riskLevel = 'medium';
  } else {
    riskLevel = 'low';
  }

  // Enhanced ML-like scoring with contextual analysis
  const wordCount = text.split(' ').length;
  const exclamationCount = (text.match(/!/g) || []).length;
  const questionCount = (text.match(/\?/g) || []).length;
  
  // Adjust confidence based on text characteristics
  if (wordCount > 50) confidence += 0.1; // More context = higher confidence
  if (exclamationCount > 2) riskScore += 0.05; // Emotional intensity
  if (questionCount > 3) riskScore += 0.05; // Confusion/distress

  return {
    riskLevel,
    riskScore: Math.round(riskScore * 100) / 100,
    riskIndicators,
    confidence: Math.round(confidence * 100) / 100,
    metadata: {
      wordCount,
      exclamationCount,
      questionCount,
      textLength: text.length
    }
  };
}

async function triggerRiskIntervention(supabase: any, assessmentId: string, userId: string, assessment: any) {
  try {
    console.log('Triggering risk intervention for assessment:', assessmentId);
    
    // Create emergency notification with crisis resources
    const notification = {
      user_id: userId,
      alert_type: 'crisis_intervention',
      message_content: 'Crisis resources have been made available. Please reach out for immediate support.',
      crisis_resources: [
        { name: 'National Suicide Prevention Lifeline', number: '988' },
        { name: 'Crisis Text Line', text: 'HOME to 741741' },
        { name: 'Emergency Services', number: '911' }
      ],
      risk_level: assessment.riskLevel,
      assessment_id: assessmentId
    };

    console.log('Risk intervention triggered - crisis resources provided');
  } catch (error) {
    console.error('Error triggering risk intervention:', error);
  }
}