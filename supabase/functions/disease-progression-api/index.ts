import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-disease-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // SECURITY: Require authentication 
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    // SECURITY FIX: Whitelist validate disease type header
    const VALID_DISEASE_TYPES = ['cvd', 'ckd', 'liver', 'prediabetes', 'copd'] as const;
    const diseaseType = req.headers.get('x-disease-type');
    if (!diseaseType || !VALID_DISEASE_TYPES.includes(diseaseType as any)) {
      return new Response(
        JSON.stringify({ error: 'Invalid or missing disease type', success: false }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Disease Progression API called for:', diseaseType);

    // SECURITY: Initialize user-scoped Supabase client for auth check
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await userSupabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    // SECURITY FIX: Read OAuth credentials server-side using service role
    // Credentials NEVER leave the server
    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: settings, error: settingsError } = await adminSupabase
      .from('disease_progression_settings')
      .select(`${diseaseType}, ${diseaseType}_api_url, ${diseaseType}_oauth_password`)
      .eq('user_id', user.id)
      .single();

    if (settingsError || !settings) {
      return new Response(
        JSON.stringify({ error: 'Disease progression settings not found', success: false }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract settings - try JSON column first, then individual columns
    let apiUrl: string | null = null;
    let oauthToken: string | null = null;

    const jsonSettings = settings[diseaseType];
    if (jsonSettings && typeof jsonSettings === 'object') {
      apiUrl = (jsonSettings as any).apiUrl || null;
      oauthToken = (jsonSettings as any).oauthPassword || null;
    }
    
    // Fallback to individual columns
    if (!apiUrl) apiUrl = settings[`${diseaseType}_api_url`] || null;
    if (!oauthToken) oauthToken = settings[`${diseaseType}_oauth_password`] || null;

    if (!apiUrl || !oauthToken) {
      return new Response(
        JSON.stringify({ 
          error: `${diseaseType.toUpperCase()} API is not properly configured. Please set API URL and OAuth credentials in settings.`,
          success: false 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the request body
    const payload = await req.json();
    console.log('Processing request for', diseaseType, '- user:', user.id);

    // SECURITY: Remove user_id from payload
    delete payload.user_id;
    delete payload.userId; 

    // Convert payload for API compatibility
    let mappedPayload = {};
    
    if (diseaseType === 'cvd') {
      const patientId = String(`CVD_${user.id}_${Date.now()}`);
      mappedPayload = {
        "Id": patientId,
        "Age": String(Math.max(18, Math.min(85, Math.round(Number(payload.age) || 45)))),
        "Gender": String(payload.gender || 'Male').toLowerCase() === 'female' ? 'Female' : 'Male',
        "Height": String(Math.max(80, Math.min(220, Math.round(Number(payload.height) || 170)))),
        "Weight": String(Math.max(40, Math.min(250, Number(payload.weight) || 70))),
        "BMI": String(Math.max(10, Math.min(60, Number(payload.bmi) || 25.0))),
        "BloodPressureDiastolic": String(Math.max(40, Math.min(150, Math.round(Number(payload.diastolic_bp || payload.blood_pressure_diastolic) || 80)))),
        "BloodPressureSystolic": String(Math.max(80, Math.min(250, Math.round(Number(payload.systolic_bp || payload.blood_pressure_systolic) || 120)))),
        "HeartRatePerMinute": String(Math.max(20, Math.min(400, Math.round(Number(payload.heart_rate || payload.heart_rate_per_minute) || 72)))),
        "PhysicalActivity": String(payload.physical_activity || 'Moderate'),
        "Smoke": String(payload.smoking === true || payload.smoking === 'true' || payload.smoking === 'Current' ? 'Current' : 'No'),
        "Tobacco": String(payload.chewing_tobacco === true || payload.chewing_tobacco === 'true' ? 'Yes' : 'No'),
        "Diet": String(payload.diet || 'Mixed'),
        "Alcohol": String(payload.alcohol || 'No'),
        "DiabetesMellitus": String(payload.diabetes_mellitus === true || payload.diabetes_mellitus === 'true' ? 'Controlled with medications' : 'No Diabetes'),
        "Hypertension": String(payload.hypertension === true || payload.hypertension === 'true' ? 'Yes' : 'No'),
        "Dyslipidaemia": String(payload.dyslipidaemia === true || payload.dyslipidaemia === 'true' ? 'Yes' : 'No')
      };
      if (payload.name) (mappedPayload as Record<string, string>)["Name"] = String(payload.name);
      if (payload.date_of_visit || payload.visit_date) (mappedPayload as Record<string, string>)["DateOfVisit"] = String(payload.date_of_visit || payload.visit_date);
    } else if (diseaseType === 'liver') {
      const patientId = String(`LIVER_${user.id}_${Date.now()}`);
      mappedPayload = {
        "id": patientId,
        "age": String(Math.max(20, Math.min(100, Math.round(Number(payload.age) || 40)))),
        "gender": String(payload.gender || 'Male'),
        "height": String(Math.max(80, Math.min(220, Math.round(Number(payload.height) || 170)))),
        "weight": String(Math.max(40, Math.min(250, Number(payload.weight) || 70))),
        "bmi": String(Math.max(15, Math.min(60, Number(payload.bmi) || 25.0))),
        "diabetes": String(payload.diabetes || 'No'),
        "dyslipidaemia": String(payload.dyslipidaemia || 'No'),
        "hypertension": String(payload.hypertension || 'No'),
        "fatty_liver": String(payload.fatty_liver || 'No'),
        "liver_disease_since": String(Math.max(0, Math.round(Number(payload.liver_disease_since) || 0))),
        "alcohol": String(payload.alcohol || 'No'),
        "alkphos_alkaline_phosphotase": String(Math.max(5, Math.min(1000, Number(payload.alkphos_alkaline_phosphotase) || 85))),
        "total_bilirubin": String(Math.max(1, Math.min(100, Number(payload.total_bilirubin) || 1.0))),
        "sgpt": String(Math.max(5, Math.min(5000, Number(payload.sgpt) || 35))),
        "sgot": String(Math.max(5, Math.min(5000, Number(payload.sgot) || 32))),
        "total_protiens": String(Math.max(0, Math.min(100, Number(payload.total_protiens) || 7.0))),
        "albumin": String(Math.max(0, Math.min(100, Number(payload.albumin) || 4.0))),
        "cholesterol": String(Math.max(10, Math.min(1000, Number(payload.cholesterol) || 200))),
        "ldl_cholesterol": String(Math.max(10, Math.min(1000, Number(payload.ldl_cholesterol) || 120))),
        "platelet_count": String(Math.max(1, Math.min(10, Number(payload.platelet_count) || 2.5)))
      };
    } else if (diseaseType === 'prediabetes') {
      const patientId = String(`PREDIABETES_${user.id}_${Date.now()}`);
      mappedPayload = {
        "id": patientId,
        "age": String(Math.max(20, Math.min(100, Math.round(Number(payload.age) || 40)))),
        "gender": String(payload.gender || 'Male'),
        "height": String(Math.max(80, Math.min(220, Math.round(Number(payload.height) || 170)))),
        "weight": String(Math.max(40, Math.min(250, Math.round(Number(payload.weight) || 70)))),
        "bmi": String(Math.max(15, Math.min(60, Math.round(Number(payload.bmi) || 25)))),
        "alcohol": String(payload.alcohol || 'No'),
        "history": String(payload.history || 'No'),
        "dyslipidaemia": String(payload.dyslipidaemia || 'No'),
        "hypertension": String(payload.hypertension || 'No'),
        "medical_history": String(payload.medical_history || 'No'),
        "symptoms": String(payload.symptoms || 'No'),
        "diet": String(payload.diet || 'Mixed'),
        "change_in_weight": String(payload.change_in_weight || 'decreased_lesser_5/same'),
        "waist": String(Math.max(60, Math.min(150, Math.round(Number(payload.waist) || 85)))),
        "physical_activity": String(payload.physical_activity || 'Moderate')
      };
    }

    console.log('Final mapped payload for', diseaseType);

    // SECURITY: OAuth token read server-side, never from client
    const apiHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'OAuth': oauthToken.trim(),
    };

    console.log('Making request to target API:', apiUrl);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: apiHeaders,
      body: JSON.stringify(mappedPayload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    console.log('Target API response status:', response.status);

    const responseText = await response.text();

    if (!response.ok) {
      console.error(`Target API Error: ${response.status} - ${response.statusText}`);
      console.error(`Target API error: ${response.status} - ${response.statusText}`);
      return new Response(
        JSON.stringify({ 
          error: 'Disease progression API request failed. Please try again.',
          success: false
        }), 
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let apiData;
    try {
      apiData = JSON.parse(responseText);
    } catch (error) {
      console.error('Failed to parse API response as JSON:', error);
      return new Response(
        JSON.stringify({ error: 'Invalid JSON response from target API', success: false }), 
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`${diseaseType.toUpperCase()} API successful response received`);

    let riskScore = 0;
    let riskLevel = 'low';
    let recommendations: string[] = [];

    if (diseaseType === 'cvd' && apiData.Data && apiData.Data.length > 0) {
      const prediction = apiData.Data[0].Prediction;
      if (prediction) {
        riskScore = parseFloat(prediction) || 0;
        riskLevel = riskScore > 0.7 ? 'high' : riskScore > 0.4 ? 'medium' : 'low';
      }
    } else if (diseaseType === 'liver' && apiData.prediction) {
      riskScore = parseFloat(apiData.prediction) || 0;
      riskLevel = riskScore > 0.7 ? 'high' : riskScore > 0.4 ? 'medium' : 'low';
    } else if (diseaseType === 'prediabetes' && apiData.prediction) {
      riskScore = parseFloat(apiData.prediction) || 0;
      riskLevel = riskScore > 0.6 ? 'high' : riskScore > 0.3 ? 'medium' : 'low';
    }

    // Store assessment using user-scoped client
    try {
      const { error: insertError } = await userSupabase
        .from('ai_disease_risk_assessments')
        .insert({
          user_id: user.id,
          disease_type: diseaseType,
          risk_score: riskScore,
          risk_level: riskLevel,
          recommendations,
          risk_factors: mappedPayload,
          confidence_score: 0.85,
          assessment_date: new Date().toISOString()
        });
      if (insertError) console.error('Error storing assessment:', insertError);
    } catch (storeError) {
      console.error('Error storing assessment:', storeError);
    }

    return new Response(JSON.stringify({
      success: true,
      data: { apiResponse: apiData, riskScore, riskLevel, recommendations, diseaseType }
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Disease progression API error:', error instanceof Error ? error.message : String(error));
    return new Response(
      JSON.stringify({ error: 'API request failed', success: false }), 
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
