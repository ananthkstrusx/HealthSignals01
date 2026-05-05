import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VitalFusionResult {
  id: string;
  timestamp: string;
  vitals: {
    heart_rate?: number;
    systolic_bp?: number;
    diastolic_bp?: number;
    spo2?: number;
    respiratory_rate?: number;
  };
  metabolic: {
    blood_glucose?: number;
    hba1c?: number;
    hemoglobin?: number;
    cholesterol?: number;
  };
  quality_metrics?: {
    confidence_score?: number;
  };
}

interface TrendResult {
  slope: number;
  intercept: number;
  rSquared: number;
  direction: 'increasing' | 'decreasing' | 'stable';
  velocity: number;
  currentValue: number;
}

interface HorizonForecast {
  hours: number;
  label: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  prediction: string;
  projectedValues?: Record<string, number>;
}

interface ForecastResponse {
  horizons: HorizonForecast[];
  dataPoints: number;
  generatedAt: string;
  watchPoints: string[];
  keyDrivers: string[];
  stabilityIndex: number;
  clinicalContext?: {
    diagnoses: string[];
    medications: string[];
    recentLabFindings: string[];
  };
}

// Clinical context types
interface ClinicalContext {
  diagnoses: Array<{ name: string; icd_code: string | null; status: string | null; category: string | null }>;
  medications: Array<{ name: string; dosage: string | null; frequency: string | null }>;
  labResults: Array<{ test_id: string; numeric_value: number | null; unit: string | null; is_abnormal: boolean | null; test_date: string }>;
  prescreening: { heart_rate: number | null; blood_pressure_systolic: number | null; blood_pressure_diastolic: number | null; notes: string | null } | null;
  symptoms: { heart_symptoms: string | null; prediabetes_symptoms: string | null } | null;
}

// Linear regression for trend analysis
function linearRegression(points: { x: number; y: number }[]): { slope: number; intercept: number; rSquared: number } {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: points[0]?.y ?? 0, rSquared: 0 };

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    sumY2 += p.y * p.y;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return { slope: 0, intercept: sumY / n, rSquared: 0 };

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R-squared
  const meanY = sumY / n;
  let ssTotal = 0, ssResidual = 0;
  
  for (const p of points) {
    ssTotal += (p.y - meanY) ** 2;
    const predicted = slope * p.x + intercept;
    ssResidual += (p.y - predicted) ** 2;
  }

  const rSquared = ssTotal === 0 ? 0 : 1 - (ssResidual / ssTotal);

  return { slope, intercept, rSquared: Math.max(0, rSquared) };
}

// Calculate trend for a specific parameter
function calculateTrend(values: (number | undefined)[], timestamps: number[]): TrendResult | null {
  const validPoints = values
    .map((v, i) => v !== undefined && v !== null ? { x: timestamps[i], y: v } : null)
    .filter((p): p is { x: number; y: number } => p !== null);

  if (validPoints.length < 3) return null;

  const regression = linearRegression(validPoints);
  const currentValue = validPoints[validPoints.length - 1].y;
  
  // Velocity is slope per day (assuming timestamps are in days)
  const velocity = regression.slope;
  
  // Direction based on slope magnitude relative to value
  const relativeChange = Math.abs(velocity) / (currentValue || 1);
  let direction: 'increasing' | 'decreasing' | 'stable';
  
  if (relativeChange < 0.01) {
    direction = 'stable';
  } else if (velocity > 0) {
    direction = 'increasing';
  } else {
    direction = 'decreasing';
  }

  return {
    slope: regression.slope,
    intercept: regression.intercept,
    rSquared: regression.rSquared,
    direction,
    velocity,
    currentValue
  };
}

// Project value at a future horizon
function projectValue(trend: TrendResult, hoursAhead: number): number {
  const daysAhead = hoursAhead / 24;
  return trend.currentValue + (trend.slope * daysAhead);
}

// Determine risk level based on projected values and normal ranges
function assessRisk(
  projections: Record<string, { current: number; projected: number; trend: TrendResult }>,
  hoursAhead: number,
  clinicalContext: ClinicalContext
): { riskLevel: 'low' | 'medium' | 'high' | 'critical'; factors: string[] } {
  const riskFactors: string[] = [];
  let maxRisk: 'low' | 'medium' | 'high' | 'critical' = 'low';

  const ranges: Record<string, { low: number; high: number; criticalLow: number; criticalHigh: number }> = {
    heart_rate: { low: 60, high: 100, criticalLow: 40, criticalHigh: 150 },
    systolic_bp: { low: 90, high: 140, criticalLow: 70, criticalHigh: 180 },
    diastolic_bp: { low: 60, high: 90, criticalLow: 40, criticalHigh: 120 },
    spo2: { low: 95, high: 100, criticalLow: 88, criticalHigh: 100 },
    blood_glucose: { low: 70, high: 140, criticalLow: 54, criticalHigh: 250 },
    hba1c: { low: 4.0, high: 5.7, criticalLow: 3.0, criticalHigh: 9.0 },
  };

  // Factor in clinical diagnoses for risk adjustment
  const hasDiabetes = clinicalContext.diagnoses.some(d => 
    d.name?.toLowerCase().includes('diabetes') || d.icd_code?.startsWith('E11')
  );
  const hasHypertension = clinicalContext.diagnoses.some(d => 
    d.name?.toLowerCase().includes('hypertension') || d.icd_code?.startsWith('I10')
  );
  const hasCardiacCondition = clinicalContext.diagnoses.some(d => 
    d.category?.toLowerCase().includes('cardiac') || d.icd_code?.startsWith('I')
  );

  // Adjust thresholds based on diagnoses
  if (hasDiabetes) {
    ranges.blood_glucose.high = 180; // More lenient for diabetics
    riskFactors.push('Active diabetes diagnosis - monitoring glucose closely');
  }
  if (hasHypertension) {
    ranges.systolic_bp.high = 130; // Stricter for hypertensives
    riskFactors.push('Hypertension - stricter BP targets');
  }

  for (const [param, data] of Object.entries(projections)) {
    const range = ranges[param];
    if (!range) continue;

    const { projected, trend } = data;

    // Critical range check
    if (projected <= range.criticalLow || projected >= range.criticalHigh) {
      maxRisk = 'critical';
      riskFactors.push(`${param.replace('_', ' ')} projected to critical range (${projected.toFixed(1)})`);
    }
    // High risk - outside normal range
    else if (projected < range.low || projected > range.high) {
      if (maxRisk !== 'critical') maxRisk = 'high';
      riskFactors.push(`${param.replace('_', ' ')} trending outside normal (${projected.toFixed(1)})`);
    }
    // Medium risk - approaching boundaries with velocity
    else if (
      (projected < range.low * 1.1 && trend.direction === 'decreasing') ||
      (projected > range.high * 0.9 && trend.direction === 'increasing')
    ) {
      if (maxRisk === 'low') maxRisk = 'medium';
      riskFactors.push(`${param.replace('_', ' ')} approaching threshold`);
    }
  }

  // Add medication-aware risk factors
  const onBloodThinners = clinicalContext.medications.some(m => 
    ['warfarin', 'aspirin', 'clopidogrel', 'rivaroxaban'].some(bt => m.name?.toLowerCase().includes(bt))
  );
  if (onBloodThinners && hasCardiacCondition) {
    riskFactors.push('On anticoagulants with cardiac condition - monitor for bleeding');
  }

  // Check for abnormal lab results
  const abnormalLabs = clinicalContext.labResults.filter(l => l.is_abnormal);
  if (abnormalLabs.length > 0) {
    if (maxRisk === 'low') maxRisk = 'medium';
    riskFactors.push(`${abnormalLabs.length} recent abnormal lab result(s)`);
  }

  return { riskLevel: maxRisk, factors: riskFactors };
}

// Generate predictions using Lovable AI with full clinical context
async function generateLLMPredictions(
  trends: Record<string, TrendResult>,
  projections: Record<string, Record<string, { current: number; projected: number }>>,
  stabilityIndex: number,
  dataPoints: number,
  clinicalContext: ClinicalContext
): Promise<{ horizons: HorizonForecast[]; watchPoints: string[]; keyDrivers: string[] }> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  
  if (!LOVABLE_API_KEY) {
    console.log("LOVABLE_API_KEY not configured, using rules-based predictions");
    return generateRulesBasedPredictions(trends, projections, stabilityIndex, clinicalContext);
  }

  try {
    // Build context for LLM with full clinical data
    const trendSummary = Object.entries(trends)
      .map(([param, t]) => `${param}: ${t.currentValue.toFixed(1)} (${t.direction}, velocity: ${t.velocity.toFixed(2)}/day, R²: ${t.rSquared.toFixed(2)})`)
      .join('\n');

    const diagnosisSummary = clinicalContext.diagnoses.length > 0
      ? clinicalContext.diagnoses.map(d => `- ${d.name} (${d.icd_code || 'no code'}) - ${d.status || 'active'}`).join('\n')
      : 'None documented';

    const medicationSummary = clinicalContext.medications.length > 0
      ? clinicalContext.medications.map(m => `- ${m.name} ${m.dosage || ''} ${m.frequency || ''}`).join('\n')
      : 'None documented';

    const labSummary = clinicalContext.labResults.length > 0
      ? clinicalContext.labResults.slice(0, 10).map(l => 
          `- ${l.is_abnormal ? '*' : ''}${l.numeric_value} ${l.unit || ''} (${l.test_date})`
        ).join('\n')
      : 'None available';

    const prescreeningSummary = clinicalContext.prescreening
      ? `HR: ${clinicalContext.prescreening.heart_rate || 'N/A'}, BP: ${clinicalContext.prescreening.blood_pressure_systolic || 'N/A'}/${clinicalContext.prescreening.blood_pressure_diastolic || 'N/A'}, Notes: ${clinicalContext.prescreening.notes || 'None'}`
      : 'None available';

    const symptomSummary = clinicalContext.symptoms
      ? `Heart symptoms: ${clinicalContext.symptoms.heart_symptoms || 'None'}, Prediabetes symptoms: ${clinicalContext.symptoms.prediabetes_symptoms || 'None'}`
      : 'None documented';

    const prompt = `You are a clinical decision support AI analyzing a patient's complete health profile for multi-horizon risk prediction.

ACTIVE DIAGNOSES:
${diagnosisSummary}

CURRENT MEDICATIONS:
${medicationSummary}

RECENT LAB FINDINGS (abnormal marked with *):
${labSummary}

HEALTH PRESCREENING:
${prescreeningSummary}

SYMPTOM ASSESSMENT:
${symptomSummary}

VITALS TRENDS (from AcuVital One scans):
${trendSummary}

STABILITY INDEX: ${stabilityIndex}/100 (higher = more stable)
DATA POINTS: ${dataPoints} scans over recent period

PROJECTIONS BY HORIZON:
6h: ${JSON.stringify(projections['6'] || {})}
12h: ${JSON.stringify(projections['12'] || {})}
24h: ${JSON.stringify(projections['24'] || {})}
48h: ${JSON.stringify(projections['48'] || {})}
7d: ${JSON.stringify(projections['168'] || {})}

CRITICAL INSTRUCTIONS:
1. Watch points MUST reference specific clinical factors (diagnoses, medications, lab trends) - not just parameter names
2. Key drivers MUST consider medication interactions and disease progression
3. Predictions should account for the patient's specific conditions (e.g., diabetes affects glucose targets)
4. Be specific, actionable, and clinically relevant`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a clinical AI assistant specializing in predictive health analytics. Provide evidence-based, actionable predictions that consider the full clinical context including diagnoses, medications, and lab results." },
          { role: "user", content: prompt }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_forecast",
              description: "Generate multi-horizon health predictions with risk levels and actionable insights based on full clinical context",
              parameters: {
                type: "object",
                properties: {
                  horizons: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        hours: { type: "number", description: "Horizon in hours (6, 12, 24, 48, or 168)" },
                        riskLevel: { type: "string", enum: ["low", "medium", "high", "critical"] },
                        confidence: { type: "number", description: "Confidence score 0-1" },
                        prediction: { type: "string", description: "Concise prediction text referencing clinical factors (max 120 chars)" }
                      },
                      required: ["hours", "riskLevel", "confidence", "prediction"]
                    }
                  },
                  watchPoints: {
                    type: "array",
                    items: { type: "string" },
                    description: "Key things to monitor - MUST reference specific diagnoses, medications, or lab values"
                  },
                  keyDrivers: {
                    type: "array",
                    items: { type: "string" },
                    description: "Main clinical factors driving the predictions - include medication interactions and disease impacts"
                  }
                },
                required: ["horizons", "watchPoints", "keyDrivers"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "generate_forecast" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Lovable AI error:", response.status, errorText);
      
      if (response.status === 429 || response.status === 402) {
        return generateRulesBasedPredictions(trends, projections, stabilityIndex, clinicalContext);
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      
      // Add labels to horizons
      const labelMap: Record<number, string> = {
        6: '6 Hours',
        12: '12 Hours',
        24: '24 Hours',
        48: '48 Hours',
        168: '7 Days'
      };
      
      result.horizons = result.horizons.map((h: HorizonForecast) => ({
        ...h,
        label: labelMap[h.hours] || `${h.hours}h`
      }));
      
      return result;
    }
    
    return generateRulesBasedPredictions(trends, projections, stabilityIndex, clinicalContext);
  } catch (error) {
    console.error("LLM prediction error:", error);
    return generateRulesBasedPredictions(trends, projections, stabilityIndex, clinicalContext);
  }
}

// Fallback rules-based predictions with clinical context
function generateRulesBasedPredictions(
  trends: Record<string, TrendResult>,
  projections: Record<string, Record<string, { current: number; projected: number }>>,
  stabilityIndex: number,
  clinicalContext: ClinicalContext
): { horizons: HorizonForecast[]; watchPoints: string[]; keyDrivers: string[] } {
  const horizonConfigs = [
    { hours: 6, label: '6 Hours', baseConfidence: 0.92 },
    { hours: 12, label: '12 Hours', baseConfidence: 0.88 },
    { hours: 24, label: '24 Hours', baseConfidence: 0.82 },
    { hours: 48, label: '48 Hours', baseConfidence: 0.75 },
    { hours: 168, label: '7 Days', baseConfidence: 0.65 }
  ];

  const horizons: HorizonForecast[] = [];
  const watchPoints: string[] = [];
  const keyDrivers: string[] = [];

  // Add diagnosis-based watch points
  const hasDiabetes = clinicalContext.diagnoses.some(d => 
    d.name?.toLowerCase().includes('diabetes') || d.icd_code?.startsWith('E11')
  );
  const hasHypertension = clinicalContext.diagnoses.some(d => 
    d.name?.toLowerCase().includes('hypertension') || d.icd_code?.startsWith('I10')
  );

  if (hasDiabetes) {
    watchPoints.push('Glucose levels - diabetes management');
    keyDrivers.push('Active Type 2 Diabetes');
  }
  if (hasHypertension) {
    watchPoints.push('Blood pressure control - hypertension');
    keyDrivers.push('Hypertension requiring BP monitoring');
  }

  // Add medication-based drivers
  const diabetesMeds = clinicalContext.medications.filter(m => 
    ['metformin', 'insulin', 'glipizide', 'glimepiride'].some(dm => m.name?.toLowerCase().includes(dm))
  );
  if (diabetesMeds.length > 0) {
    keyDrivers.push(`On ${diabetesMeds.map(m => m.name).join(', ')} for glucose control`);
  }

  const bpMeds = clinicalContext.medications.filter(m => 
    ['lisinopril', 'amlodipine', 'losartan', 'metoprolol', 'atenolol'].some(bp => m.name?.toLowerCase().includes(bp))
  );
  if (bpMeds.length > 0) {
    keyDrivers.push(`BP managed with ${bpMeds.map(m => m.name).join(', ')}`);
  }

  // Add abnormal lab watch points
  const abnormalLabs = clinicalContext.labResults.filter(l => l.is_abnormal);
  if (abnormalLabs.length > 0) {
    watchPoints.push(`${abnormalLabs.length} abnormal lab value(s) require follow-up`);
  }

  for (const config of horizonConfigs) {
    const proj = projections[config.hours.toString()] || {};
    
    // Build projections with trends
    const projWithTrends: Record<string, { current: number; projected: number; trend: TrendResult }> = {};
    for (const [param, values] of Object.entries(proj)) {
      if (trends[param]) {
        projWithTrends[param] = { ...values, trend: trends[param] };
      }
    }
    
    const { riskLevel, factors } = assessRisk(projWithTrends, config.hours, clinicalContext);
    
    // Adjust confidence based on stability and data quality
    const avgRSquared = Object.values(trends).reduce((sum, t) => sum + t.rSquared, 0) / Math.max(Object.keys(trends).length, 1);
    const stabilityBonus = (stabilityIndex / 100) * 0.1;
    const dataQualityBonus = avgRSquared * 0.08;
    const confidence = Math.min(0.98, config.baseConfidence + stabilityBonus + dataQualityBonus);
    
    // Generate prediction text with clinical context
    let prediction = '';
    if (factors.length === 0) {
      prediction = 'Stable trajectory - continue current management';
    } else if (riskLevel === 'critical') {
      prediction = `Critical: ${factors[0]}`;
    } else if (riskLevel === 'high') {
      prediction = `Alert: ${factors[0]}`;
    } else {
      prediction = `Monitor: ${factors[0]}`;
    }
    
    // Only add unique factors to watch points
    for (const factor of factors.slice(0, 2)) {
      if (!watchPoints.includes(factor)) {
        watchPoints.push(factor);
      }
    }
    
    horizons.push({
      hours: config.hours,
      label: config.label,
      riskLevel,
      confidence,
      prediction: prediction.substring(0, 120)
    });
  }

  // Identify vital trend key drivers
  const sortedTrends = Object.entries(trends)
    .filter(([_, t]) => t.direction !== 'stable')
    .sort((a, b) => Math.abs(b[1].velocity) - Math.abs(a[1].velocity));
  
  keyDrivers.push(...sortedTrends.slice(0, 2).map(([param, t]) => 
    `${param.replace('_', ' ')}: ${t.direction} (${t.velocity > 0 ? '+' : ''}${t.velocity.toFixed(2)}/day)`
  ));

  return { 
    horizons, 
    watchPoints: [...new Set(watchPoints)].slice(0, 5), 
    keyDrivers: keyDrivers.length > 0 ? keyDrivers : ['Stable parameters - no significant drivers']
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get patient ID from request
    const { patientId } = await req.json();
    
    if (!patientId) {
      return new Response(
        JSON.stringify({ error: "patientId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Generating multi-horizon forecast for patient: ${patientId}`);

    // Fetch clinical context in parallel
    const [
      { data: diagnoses },
      { data: medications },
      { data: labResults },
      { data: prescreening },
      { data: symptoms }
    ] = await Promise.all([
      // Active diagnoses
      supabase
        .from("diagnoses")
        .select("name, icd_code, status, category")
        .eq("user_id", patientId)
        .eq("present", true),
      
      // Active medications
      supabase
        .from("medications")
        .select("name, dosage, frequency")
        .eq("user_id", patientId)
        .eq("active", true),
      
      // Recent lab results (last 90 days)
      supabase
        .from("laboratory_results")
        .select("test_id, numeric_value, unit, is_abnormal, test_date")
        .eq("user_id", patientId)
        .gte("test_date", new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .order("test_date", { ascending: false })
        .limit(20),
      
      // Most recent prescreening
      supabase
        .from("health_prescreening")
        .select("heart_rate, blood_pressure_systolic, blood_pressure_diastolic, notes")
        .eq("user_id", patientId)
        .order("screening_date", { ascending: false })
        .limit(1)
        .maybeSingle(),
      
      // Most recent symptom assessment
      supabase
        .from("symptom_assessments_prescreening")
        .select("heart_symptoms, prediabetes_symptoms")
        .eq("user_id", patientId)
        .order("assessment_date", { ascending: false })
        .limit(1)
        .maybeSingle()
    ]);

    const clinicalContext: ClinicalContext = {
      diagnoses: diagnoses || [],
      medications: medications || [],
      labResults: labResults || [],
      prescreening: prescreening,
      symptoms: symptoms
    };

    console.log(`Clinical context: ${clinicalContext.diagnoses.length} diagnoses, ${clinicalContext.medications.length} medications, ${clinicalContext.labResults.length} lab results`);

    // Fetch recent AcuVital scans (last 30 scans) with outputs
    const { data: scans, error: scansError } = await supabase
      .from("acuvital_scans")
      .select("id, scan_timestamp, signal_quality_score, convergence_status, context_profile")
      .eq("user_id", patientId)
      .order("scan_timestamp", { ascending: true })
      .limit(30);

    if (scansError) {
      console.error("Error fetching scans:", scansError);
      throw scansError;
    }

    if (!scans || scans.length < 3) {
      return new Response(
        JSON.stringify({ 
          error: "Insufficient data",
          message: "At least 3 AcuVital One scans are required for predictions",
          dataPoints: scans?.length || 0
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch outputs for each scan to get vitals and metabolic data
    const scanIds = scans.map(s => s.id);
    const { data: outputs, error: outputsError } = await supabase
      .from("acuvital_outputs")
      .select("scan_id, metric_type, value, domain")
      .in("scan_id", scanIds);

    if (outputsError) {
      console.error("Error fetching outputs:", outputsError);
    }

    // Map outputs to scans
    const outputsByScan: Record<string, Record<string, number>> = {};
    for (const output of (outputs || [])) {
      if (!outputsByScan[output.scan_id]) {
        outputsByScan[output.scan_id] = {};
      }
      if (output.value !== null) {
        outputsByScan[output.scan_id][output.metric_type] = output.value;
      }
    }

    // Fetch stability index
    const { data: stabilityData } = await supabase
      .from("monitoring_stability_index")
      .select("stability_score")
      .eq("user_id", patientId)
      .order("calculated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const stabilityIndex = stabilityData?.stability_score ?? 70;

    // Convert scan dates to numeric timestamps (days from first scan)
    const firstScanDate = new Date(scans[0].scan_timestamp).getTime();
    const timestamps = scans.map(s => 
      (new Date(s.scan_timestamp).getTime() - firstScanDate) / (1000 * 60 * 60 * 24)
    );

    // Calculate trends for each parameter using outputs
    const trends: Record<string, TrendResult> = {};
    
    // Helper to get values from outputs by scan
    const getMetricValues = (metricType: string): (number | undefined)[] => {
      return scans.map(s => outputsByScan[s.id]?.[metricType]);
    };

    const hrValues = getMetricValues('heart_rate');
    const hrTrend = calculateTrend(hrValues, timestamps);
    if (hrTrend) trends.heart_rate = hrTrend;

    const sbpValues = getMetricValues('systolic_bp');
    const sbpTrend = calculateTrend(sbpValues, timestamps);
    if (sbpTrend) trends.systolic_bp = sbpTrend;

    const dbpValues = getMetricValues('diastolic_bp');
    const dbpTrend = calculateTrend(dbpValues, timestamps);
    if (dbpTrend) trends.diastolic_bp = dbpTrend;

    const spo2Values = getMetricValues('spo2');
    const spo2Trend = calculateTrend(spo2Values, timestamps);
    if (spo2Trend) trends.spo2 = spo2Trend;

    const glucoseValues = getMetricValues('glucose');
    const glucoseTrend = calculateTrend(glucoseValues, timestamps);
    if (glucoseTrend) trends.blood_glucose = glucoseTrend;

    const hba1cValues = getMetricValues('hba1c');
    const hba1cTrend = calculateTrend(hba1cValues, timestamps);
    if (hba1cTrend) trends.hba1c = hba1cTrend;

    console.log("Calculated trends:", Object.keys(trends));

    // Calculate projections for each horizon
    const horizonHours = [6, 12, 24, 48, 168];
    const projections: Record<string, Record<string, { current: number; projected: number }>> = {};

    for (const hours of horizonHours) {
      projections[hours.toString()] = {};
      for (const [param, trend] of Object.entries(trends)) {
        projections[hours.toString()][param] = {
          current: trend.currentValue,
          projected: projectValue(trend, hours)
        };
      }
    }

    // Generate predictions (LLM or rules-based) with clinical context
    const { horizons, watchPoints, keyDrivers } = await generateLLMPredictions(
      trends,
      projections,
      stabilityIndex,
      scans.length,
      clinicalContext
    );

    const response: ForecastResponse = {
      horizons,
      dataPoints: scans.length,
      generatedAt: new Date().toISOString(),
      watchPoints,
      keyDrivers,
      stabilityIndex,
      clinicalContext: {
        diagnoses: clinicalContext.diagnoses.map(d => d.name).filter(Boolean) as string[],
        medications: clinicalContext.medications.map(m => m.name).filter(Boolean) as string[],
        recentLabFindings: clinicalContext.labResults.filter(l => l.is_abnormal).map(l => `${l.numeric_value} ${l.unit}`).slice(0, 3)
      }
    };

    console.log("Forecast generated successfully with clinical context:", {
      horizons: response.horizons.map(h => h.riskLevel),
      diagnoses: response.clinicalContext?.diagnoses.length,
      medications: response.clinicalContext?.medications.length
    });

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Multi-horizon forecast error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
