import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { performForecuraSkinAIAnalysis } from './forecura-skin-ai.ts'

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageUrl, bodyLocation, aiModel, userId, metadata } = await req.json();
    
    console.log('Forecura Skin AI Analysis Request:', {
      imageUrl,
      bodyLocation,
      aiModel,
      userId,
      metadata
    });

    // Perform comprehensive Forecura Skin AI analysis
    const forecuraAnalysis = await performForecuraSkinAIAnalysis({
      imageUrl,
      bodyLocation,
      aiModel,
      metadata
    });

    // Initialize Supabase client for database operations
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Store the comprehensive analysis in the database
    const { data: dbRecord, error: dbError } = await supabase
      .from('ai_dermatology_analyses')
      .insert({
        user_id: userId,
        image_url: imageUrl,
        body_location: bodyLocation,
        skin_condition: forecuraAnalysis.primary_diagnosis,
        confidence_score: forecuraAnalysis.confidence_score,
        ai_model: aiModel,
        ai_diagnoses: forecuraAnalysis,
        pytorch_enhanced: true,
        ml_model_version: 'Forecura-SkinGPT-v1.0'
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      throw new Error(`Failed to store analysis: ${dbError.message}`);
    }

    console.log('Forecura Skin AI analysis completed and stored');
    
    return new Response(
      JSON.stringify(dbRecord),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in Forecura Skin AI analysis:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Forecura Skin AI analysis failed', 
        details: error instanceof Error ? error.message : String(error),
        skin_condition: 'Analysis failed',
        confidence_score: 0,
        ai_diagnoses: {
          primary_diagnosis: 'Analysis Error',
          differential_diagnoses: [],
          recommendations: [{ action: 'Please try again or consult a dermatologist', priority: 'routine', description: 'Technical error occurred during analysis' }]
        }
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
