import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { userIdSchema, timeRangeSchema, handleValidationError, sanitizeString } from '../_shared/inputValidation.ts';

// Input validation schema
const requestSchema = z.object({
  userId: userIdSchema,
  timeRange: timeRangeSchema.default('month'),
  focusArea: z.string().max(100).optional(),
  latestReading: z.any().optional()
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const { userId, timeRange, focusArea, latestReading } = validationResult.data;

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Required environment variables not configured');
    }

    // Initialize Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch historical AI biomarker data (excluding the latest one)
    const limit = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : timeRange === 'quarter' ? 90 : 100;
    const { data: historyData, error: historyError } = await supabase
      .from('ai_biomarker_readings')
      .select('*')
      .eq('user_id', userId)
      .order('scan_date', { ascending: false })
      .limit(limit + 1); // Get one extra to ensure we have enough historical data

    if (historyError) {
      throw new Error(`Failed to fetch history: ${historyError.message}`);
    }

    if (!historyData || historyData.length === 0) {
      return new Response(
        JSON.stringify({
          overallInsight: "Not enough historical data available yet. Complete a few more biomarker scans to enable AI-powered predictions.",
          keyPatterns: [],
          predictions: [],
          riskAlerts: [],
          recommendations: []
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use latestReading from request, or fall back to most recent from DB
    const currentReading = latestReading || historyData[0];
    // Historical data excludes the current reading
    const historicalData = latestReading && historyData.length > 1 ? historyData.slice(1) : historyData.slice(1);

    // Prepare data summary for AI analysis
    const dataSummary = prepareDataSummary(currentReading, historicalData);

    // Build AI prompt based on focus area
    const systemPrompt = `You are an advanced AI health analyst specializing in predictive health analytics and personalized medicine. 
Analyze the provided VitalFusion health data trends and provide:
1. Key insights about health patterns and trends
2. Risk predictions based on current trajectories
3. Personalized, actionable recommendations
4. Early warning signs if any concerning trends are detected

Be specific, evidence-based, and provide quantifiable insights where possible.
Focus on being helpful and empowering, not alarming.
Always remind users to consult healthcare professionals for medical decisions.`;

    const userPrompt = focusArea 
      ? `Analyze this user's ${focusArea} health trends and provide focused insights:\n\n${dataSummary}`
      : `Provide comprehensive health insights and predictions based on the following historical data:\n\n${dataSummary}`;

    // Call Lovable AI for analysis
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'generate_health_analysis',
              description: 'Generate comprehensive health analysis with predictions and recommendations',
              parameters: {
                type: 'object',
                properties: {
                  overallInsight: {
                    type: 'string',
                    description: 'A comprehensive 2-3 sentence overview of the health trends'
                  },
                  keyPatterns: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        metric: { type: 'string' },
                        trend: { type: 'string', enum: ['improving', 'stable', 'declining', 'fluctuating'] },
                        description: { type: 'string' }
                      },
                      required: ['metric', 'trend', 'description']
                    },
                    description: 'Observed patterns in key health metrics'
                  },
                  predictions: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        timeframe: { type: 'string' },
                        metric: { type: 'string' },
                        prediction: { type: 'string' },
                        confidence: { type: 'string', enum: ['low', 'medium', 'high'] }
                      },
                      required: ['timeframe', 'metric', 'prediction', 'confidence']
                    },
                    description: 'Predicted health outcomes based on current trends'
                  },
                  riskAlerts: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        level: { type: 'string', enum: ['low', 'moderate', 'high'] },
                        category: { type: 'string' },
                        description: { type: 'string' },
                        action: { type: 'string' }
                      },
                      required: ['level', 'category', 'description', 'action']
                    },
                    description: 'Risk alerts requiring attention'
                  },
                  recommendations: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                        category: { type: 'string' },
                        title: { type: 'string' },
                        description: { type: 'string' },
                        expectedImpact: { type: 'string' }
                      },
                      required: ['priority', 'category', 'title', 'description']
                    },
                    description: 'Personalized recommendations for health improvement'
                  },
                  strengths: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Positive health aspects to celebrate and maintain'
                  }
                },
                required: ['overallInsight', 'keyPatterns', 'predictions', 'recommendations']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'generate_health_analysis' } }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI service requires additional credits. Please contact support.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI analysis failed: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
    
    if (!toolCall) {
      throw new Error('No structured analysis returned from AI');
    }

    const analysis = JSON.parse(toolCall.function.arguments);

    // Add metadata
    const result = {
      ...analysis,
      metadata: {
        dataPoints: historyData.length,
        timeRange,
        focusArea: focusArea || 'comprehensive',
        analysisDate: new Date().toISOString(),
        model: 'google/gemini-2.5-flash'
      }
    };

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in health-trend-predictions:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to generate predictions' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function prepareDataSummary(currentReading: any, historicalData: any[]): string {
  const vitals = currentReading.vitals || {};
  const biomarkers = currentReading.biomarkers || {};
  const riskScores = currentReading.risk_scores || {};
  
  // Get oldest reading for comparison if available
  const oldest = historicalData.length > 0 ? historicalData[historicalData.length - 1] : null;
  const vitalsOldest = oldest?.vitals || {};
  const biomarkersOldest = oldest?.biomarkers || {};
  
  const summary = `
CURRENT HEALTH STATUS (Latest Scan - ${new Date(currentReading.scanDate || currentReading.scan_date).toLocaleDateString()}):

CURRENT VITAL SIGNS:
- Heart Rate: ${vitals.heart_rate?.toFixed(1) || 'N/A'} bpm
- HRV: ${vitals.hrv?.toFixed(1) || 'N/A'} ms
- Blood Pressure: ${vitals.systolic_bp?.toFixed(0) || 'N/A'}/${vitals.diastolic_bp?.toFixed(0) || 'N/A'} mmHg
- SpO2: ${vitals.oxygen_saturation?.toFixed(1) || 'N/A'}%
- Respiratory Rate: ${vitals.respiration_rate?.toFixed(1) || 'N/A'} /min
- Temperature: ${vitals.temperature?.toFixed(1) || 'N/A'} °F

CURRENT BIOMARKERS:
- HbA1c: ${biomarkers.hbA1c?.toFixed(2) || 'N/A'}%
- Blood Glucose: ${biomarkers.blood_glucose?.toFixed(1) || 'N/A'} mg/dL
- Total Cholesterol: ${biomarkers.total_cholesterol?.toFixed(1) || 'N/A'} mg/dL
- Hemoglobin: ${biomarkers.hemoglobin?.toFixed(2) || 'N/A'} g/dL
- Hematocrit: ${biomarkers.hematocrit?.toFixed(1) || 'N/A'}%
- Bilirubin: ${biomarkers.bilirubin?.toFixed(2) || 'N/A'} mg/dL

CURRENT RISK SCORES:
- Cardiovascular Risk: ${riskScores.cardiovascular_risk?.toFixed(1) || riskScores.cardiac_risk?.toFixed(1) || 'N/A'}%
- Diabetes Risk: ${riskScores.diabetes_risk?.toFixed(1) || 'N/A'}%
- Metabolic Risk: ${riskScores.metabolic_risk?.toFixed(1) || 'N/A'}%
- Overall Health Risk: ${riskScores.overall_health_risk?.toFixed(1) || 'N/A'}%

${historicalData.length > 0 ? `
HISTORICAL TRENDS (Based on ${historicalData.length} previous readings):

VITAL SIGNS TRENDS:
- Heart Rate: ${vitalsOldest.heart_rate?.toFixed(1) || 'N/A'} → ${vitals.heart_rate?.toFixed(1) || 'N/A'} bpm (Change: ${calculateChange(vitalsOldest.heart_rate, vitals.heart_rate)})
- Blood Pressure: ${vitalsOldest.systolic_bp?.toFixed(0) || 'N/A'}/${vitalsOldest.diastolic_bp?.toFixed(0) || 'N/A'} → ${vitals.systolic_bp?.toFixed(0) || 'N/A'}/${vitals.diastolic_bp?.toFixed(0) || 'N/A'} mmHg
- SpO2: ${vitalsOldest.oxygen_saturation?.toFixed(1) || 'N/A'} → ${vitals.oxygen_saturation?.toFixed(1) || 'N/A'}% (Change: ${calculateChange(vitalsOldest.oxygen_saturation, vitals.oxygen_saturation)})

BIOMARKER TRENDS:
- HbA1c: ${biomarkersOldest.hbA1c?.toFixed(2) || 'N/A'} → ${biomarkers.hbA1c?.toFixed(2) || 'N/A'}% (Change: ${calculateChange(biomarkersOldest.hbA1c, biomarkers.hbA1c)})
- Blood Glucose: ${biomarkersOldest.blood_glucose?.toFixed(1) || 'N/A'} → ${biomarkers.blood_glucose?.toFixed(1) || 'N/A'} mg/dL (Change: ${calculateChange(biomarkersOldest.blood_glucose, biomarkers.blood_glucose)})
- Total Cholesterol: ${biomarkersOldest.total_cholesterol?.toFixed(1) || 'N/A'} → ${biomarkers.total_cholesterol?.toFixed(1) || 'N/A'} mg/dL (Change: ${calculateChange(biomarkersOldest.total_cholesterol, biomarkers.total_cholesterol)})
- Hemoglobin: ${biomarkersOldest.hemoglobin?.toFixed(2) || 'N/A'} → ${biomarkers.hemoglobin?.toFixed(2) || 'N/A'} g/dL

VARIABILITY ANALYSIS:
${calculateVariability(historicalData)}

TIME PERIOD: ${new Date(oldest.scan_date).toLocaleDateString()} to ${new Date(currentReading.scanDate || currentReading.scan_date).toLocaleDateString()}
` : 'No historical data available for trend analysis. Complete more scans to enable trend tracking.'}

IMPORTANT: When analyzing this data, always refer to the "CURRENT" values as the patient's present status. Historical trends should only be used to identify patterns and predict future trajectories.
`;

  return summary;
}

function calculateChange(oldValue: number | undefined, newValue: number | undefined): string {
  if (oldValue === undefined || newValue === undefined) return 'N/A';
  const change = newValue - oldValue;
  const percent = oldValue !== 0 ? ((change / oldValue) * 100).toFixed(1) : '0.0';
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(2)} (${sign}${percent}%)`;
}

function calculateVariability(historyData: any[]): string {
  const hrValues = historyData.map(d => d.vitals?.heart_rate).filter(v => v !== undefined);
  const bpSystolicValues = historyData.map(d => d.vitals?.systolic_bp).filter(v => v !== undefined);
  const glucoseValues = historyData.map(d => d.biomarkers?.blood_glucose).filter(v => v !== undefined);
  
  const calculateStd = (values: number[]) => {
    if (values.length === 0) return 0;
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sq, n) => sq + Math.pow(n - avg, 2), 0) / values.length;
    return Math.sqrt(variance);
  };
  
  return `
- Heart Rate Variability: σ = ${calculateStd(hrValues).toFixed(2)} bpm (${hrValues.length} readings)
- Blood Pressure Variability: σ = ${calculateStd(bpSystolicValues).toFixed(2)} mmHg
- Glucose Variability: σ = ${calculateStd(glucoseValues).toFixed(2)} mg/dL
`;
}
