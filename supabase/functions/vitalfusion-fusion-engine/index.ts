import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FusionInput {
  patientId: string;
  admissionId?: string;
  deviceObservations: any[];
  vitalfusionScreening?: any;
  computeDigitalTwin?: boolean;
  computeStabilityIndex?: boolean;
  generateInsights?: boolean;
}

interface FusedState {
  heartRate: { value: number; confidence: number; source: string };
  spo2: { value: number; confidence: number; source: string };
  bloodPressure: { systolic: number; diastolic: number; confidence: number; source: string };
  respiratoryRate: { value: number; confidence: number; source: string };
  temperature: { value: number; confidence: number; source: string };
  glucose: { value: number; confidence: number; source: string };
}

// Temporal smoothing using exponential moving average
function temporalSmooth(values: number[], alpha: number = 0.3): number {
  if (values.length === 0) return 0;
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = alpha * values[i] + (1 - alpha) * ema;
  }
  return ema;
}

// Compute concordance score between device and AI values
function computeConcordance(deviceValue: number, aiValue: number, tolerance: number): number {
  if (!deviceValue || !aiValue) return 0.5;
  const diff = Math.abs(deviceValue - aiValue);
  const normalizedDiff = diff / tolerance;
  return Math.max(0, 1 - normalizedDiff);
}

// Detect drift in device readings
function detectDrift(recentValues: number[], baselineValue: number): { hasDrift: boolean; coefficient: number } {
  if (recentValues.length < 3) return { hasDrift: false, coefficient: 0 };
  const avgRecent = recentValues.reduce((a, b) => a + b, 0) / recentValues.length;
  const drift = (avgRecent - baselineValue) / baselineValue;
  return { hasDrift: Math.abs(drift) > 0.1, coefficient: drift };
}

// Fuse device observations with VitalFusion AI screening
function fuseObservations(deviceObs: any[], aiScreening: any): { fusedState: FusedState; concordanceScores: any } {
  const fusedState: FusedState = {
    heartRate: { value: 0, confidence: 0, source: 'none' },
    spo2: { value: 0, confidence: 0, source: 'none' },
    bloodPressure: { systolic: 0, diastolic: 0, confidence: 0, source: 'none' },
    respiratoryRate: { value: 0, confidence: 0, source: 'none' },
    temperature: { value: 0, confidence: 0, source: 'none' },
    glucose: { value: 0, confidence: 0, source: 'none' },
  };
  
  const concordanceScores: Record<string, number> = {};
  
  // Map device observations by parameter
  const deviceValues: Record<string, number[]> = {};
  for (const obs of deviceObs) {
    const param = obs.parameter_code || obs.loinc_code;
    if (!deviceValues[param]) deviceValues[param] = [];
    deviceValues[param].push(parseFloat(obs.value));
  }
  
  // Get AI screening values
  const aiVitals = aiScreening?.vitals || {};
  
  // Fuse heart rate
  const hrDevice = deviceValues['8867-4'] || deviceValues['heart_rate'] || [];
  const hrAI = aiVitals.heartRate;
  if (hrDevice.length > 0 && hrAI) {
    const deviceHR = temporalSmooth(hrDevice);
    const concordance = computeConcordance(deviceHR, hrAI, 10);
    concordanceScores.heartRate = concordance;
    // Weighted fusion favoring device if concordance is high
    const weight = concordance > 0.8 ? 0.7 : 0.5;
    fusedState.heartRate = {
      value: Math.round(weight * deviceHR + (1 - weight) * hrAI),
      confidence: concordance,
      source: concordance > 0.8 ? 'device' : 'fused'
    };
  } else if (hrDevice.length > 0) {
    fusedState.heartRate = { value: Math.round(temporalSmooth(hrDevice)), confidence: 0.9, source: 'device' };
  } else if (hrAI) {
    fusedState.heartRate = { value: Math.round(hrAI), confidence: 0.7, source: 'ai' };
  }
  
  // Fuse SpO2
  const spo2Device = deviceValues['59408-5'] || deviceValues['spo2'] || [];
  const spo2AI = aiVitals.spo2;
  if (spo2Device.length > 0 && spo2AI) {
    const deviceSpO2 = temporalSmooth(spo2Device);
    const concordance = computeConcordance(deviceSpO2, spo2AI, 3);
    concordanceScores.spo2 = concordance;
    const weight = concordance > 0.8 ? 0.8 : 0.5;
    fusedState.spo2 = {
      value: Math.round(weight * deviceSpO2 + (1 - weight) * spo2AI),
      confidence: concordance,
      source: concordance > 0.8 ? 'device' : 'fused'
    };
  } else if (spo2Device.length > 0) {
    fusedState.spo2 = { value: Math.round(temporalSmooth(spo2Device)), confidence: 0.95, source: 'device' };
  } else if (spo2AI) {
    fusedState.spo2 = { value: Math.round(spo2AI), confidence: 0.7, source: 'ai' };
  }
  
  // Fuse Blood Pressure
  const bpSysDevice = deviceValues['8480-6'] || deviceValues['systolic'] || [];
  const bpDiaDevice = deviceValues['8462-4'] || deviceValues['diastolic'] || [];
  const bpAI = aiVitals.bloodPressure;
  if (bpSysDevice.length > 0 && bpDiaDevice.length > 0) {
    fusedState.bloodPressure = {
      systolic: Math.round(temporalSmooth(bpSysDevice)),
      diastolic: Math.round(temporalSmooth(bpDiaDevice)),
      confidence: 0.9,
      source: 'device'
    };
    if (bpAI) {
      concordanceScores.bloodPressure = computeConcordance(fusedState.bloodPressure.systolic, bpAI.systolic, 15);
    }
  } else if (bpAI) {
    fusedState.bloodPressure = {
      systolic: Math.round(bpAI.systolic),
      diastolic: Math.round(bpAI.diastolic),
      confidence: 0.65,
      source: 'ai'
    };
  }
  
  // Fuse Respiratory Rate
  const rrDevice = deviceValues['9279-1'] || deviceValues['respiratory_rate'] || [];
  const rrAI = aiVitals.respiratoryRate;
  if (rrDevice.length > 0) {
    fusedState.respiratoryRate = { value: Math.round(temporalSmooth(rrDevice)), confidence: 0.9, source: 'device' };
  } else if (rrAI) {
    fusedState.respiratoryRate = { value: Math.round(rrAI), confidence: 0.6, source: 'ai' };
  }
  
  // Temperature
  const tempDevice = deviceValues['8310-5'] || deviceValues['temperature'] || [];
  if (tempDevice.length > 0) {
    fusedState.temperature = { value: parseFloat(temporalSmooth(tempDevice).toFixed(1)), confidence: 0.95, source: 'device' };
  }
  
  // Glucose
  const glucoseDevice = deviceValues['2339-0'] || deviceValues['glucose'] || [];
  const glucoseAI = aiScreening?.biomarkers?.bloodGlucose;
  if (glucoseDevice.length > 0) {
    fusedState.glucose = { value: Math.round(temporalSmooth(glucoseDevice)), confidence: 0.95, source: 'device' };
  } else if (glucoseAI) {
    fusedState.glucose = { value: Math.round(glucoseAI), confidence: 0.5, source: 'ai' };
  }
  
  return { fusedState, concordanceScores };
}

// Calculate stability index (0-100)
function calculateStabilityIndex(fusedState: FusedState, concordanceScores: any, baseline?: any): any {
  const weights = {
    vitals: 0.30,
    biomarker: 0.25,
    concordance: 0.20,
    deviceReliability: 0.15,
    baselineDeviation: 0.10
  };
  
  // Vitals stability score
  let vitalsScore = 100;
  if (fusedState.heartRate.value < 50 || fusedState.heartRate.value > 120) vitalsScore -= 20;
  if (fusedState.spo2.value < 92) vitalsScore -= 30;
  if (fusedState.bloodPressure.systolic > 160 || fusedState.bloodPressure.systolic < 90) vitalsScore -= 15;
  if (fusedState.respiratoryRate.value > 24 || fusedState.respiratoryRate.value < 10) vitalsScore -= 15;
  vitalsScore = Math.max(0, vitalsScore);
  
  // Biomarker trend score (simplified)
  const biomarkerScore = fusedState.glucose.value > 0 && fusedState.glucose.value < 200 ? 85 : 60;
  
  // Concordance score (average of all concordances)
  const concordanceValues = Object.values(concordanceScores).filter(v => typeof v === 'number') as number[];
  const avgConcordance = concordanceValues.length > 0 
    ? (concordanceValues.reduce((a, b) => a + b, 0) / concordanceValues.length) * 100 
    : 70;
  
  // Device reliability (based on confidence scores)
  const confidences = [
    fusedState.heartRate.confidence,
    fusedState.spo2.confidence,
    fusedState.bloodPressure.confidence
  ].filter(c => c > 0);
  const deviceReliability = confidences.length > 0
    ? (confidences.reduce((a, b) => a + b, 0) / confidences.length) * 100
    : 70;
  
  // Baseline deviation penalty
  let baselineDeviation = 0;
  if (baseline) {
    if (fusedState.heartRate.value && baseline.heartRate) {
      const hrDev = Math.abs(fusedState.heartRate.value - baseline.heartRate) / baseline.heartRate;
      if (hrDev > 0.2) baselineDeviation += 20;
    }
  }
  const baselineScore = Math.max(0, 100 - baselineDeviation);
  
  // Weighted stability index
  const stabilityIndex = 
    weights.vitals * vitalsScore +
    weights.biomarker * biomarkerScore +
    weights.concordance * avgConcordance +
    weights.deviceReliability * deviceReliability +
    weights.baselineDeviation * baselineScore;
  
  // Determine trend and risk level
  let trendDirection = 'stable';
  let riskLevel = 'low';
  if (stabilityIndex < 40) riskLevel = 'critical';
  else if (stabilityIndex < 60) riskLevel = 'high';
  else if (stabilityIndex < 75) riskLevel = 'moderate';
  
  return {
    stabilityScore: Math.round(stabilityIndex * 10) / 10,
    vitalsStabilityScore: vitalsScore,
    biomarkerTrendScore: biomarkerScore,
    validationConcordanceScore: avgConcordance,
    deviceReliabilityScore: deviceReliability,
    baselineDeviationPenalty: baselineDeviation,
    trendDirection,
    riskLevel,
    contributingFactors: {
      lowSpO2: fusedState.spo2.value < 92,
      abnormalHR: fusedState.heartRate.value < 50 || fusedState.heartRate.value > 120,
      highBP: fusedState.bloodPressure.systolic > 160,
      lowConcordance: avgConcordance < 70
    }
  };
}

// Generate insight moments
function generateInsights(fusedState: FusedState, stabilityData: any, previousFused?: FusedState): any[] {
  const insights: any[] = [];
  
  // SpO2 concerns
  if (fusedState.spo2.value > 0 && fusedState.spo2.value < 94) {
    insights.push({
      title: 'Oxygen Saturation Below Optimal',
      description: `SpO₂ is ${fusedState.spo2.value}%, which is below the normal range of 95-100%.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'spo2', value: fusedState.spo2.value, trend: 'low' }],
      severity: fusedState.spo2.value < 90 ? 'critical' : 'warning',
      recommendedAction: 'Consider supplemental oxygen assessment and respiratory evaluation.'
    });
  }
  
  // Heart rate concerns
  if (fusedState.heartRate.value > 110) {
    insights.push({
      title: 'Elevated Heart Rate Detected',
      description: `Heart rate is ${fusedState.heartRate.value} bpm, above normal resting range.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'heartRate', value: fusedState.heartRate.value, trend: 'high' }],
      severity: fusedState.heartRate.value > 130 ? 'critical' : 'warning',
      recommendedAction: 'Monitor for signs of distress. Consider ECG if persistent.'
    });
  } else if (fusedState.heartRate.value > 0 && fusedState.heartRate.value < 55) {
    insights.push({
      title: 'Low Heart Rate Noted',
      description: `Heart rate is ${fusedState.heartRate.value} bpm, below typical range.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'heartRate', value: fusedState.heartRate.value, trend: 'low' }],
      severity: fusedState.heartRate.value < 45 ? 'critical' : 'warning',
      recommendedAction: 'Verify with manual pulse check. Review medications.'
    });
  }
  
  // Blood pressure concerns
  if (fusedState.bloodPressure.systolic > 160) {
    insights.push({
      title: 'Hypertensive Reading',
      description: `Blood pressure ${fusedState.bloodPressure.systolic}/${fusedState.bloodPressure.diastolic} mmHg indicates elevated pressure.`,
      insightType: 'anomaly',
      supportingSignals: [{ parameter: 'bloodPressure', value: fusedState.bloodPressure.systolic, trend: 'high' }],
      severity: fusedState.bloodPressure.systolic > 180 ? 'critical' : 'warning',
      recommendedAction: 'Re-measure after 5 minutes rest. Consider medication review.'
    });
  }
  
  // Stability trend insight
  if (stabilityData.riskLevel === 'high' || stabilityData.riskLevel === 'critical') {
    insights.push({
      title: 'Declining Stability Index',
      description: `Patient stability score is ${stabilityData.stabilityScore}/100, indicating ${stabilityData.riskLevel} risk.`,
      insightType: 'prediction',
      supportingSignals: Object.entries(stabilityData.contributingFactors)
        .filter(([_, v]) => v)
        .map(([k]) => ({ parameter: k, value: true, trend: 'concerning' })),
      severity: stabilityData.riskLevel === 'critical' ? 'critical' : 'warning',
      recommendedAction: 'Increase monitoring frequency. Consider clinical review.'
    });
  }
  
  // Positive insight if stable
  if (stabilityData.stabilityScore >= 85) {
    insights.push({
      title: 'Stable Vital Signs',
      description: 'All monitored parameters are within normal ranges with good device concordance.',
      insightType: 'trend',
      supportingSignals: [],
      severity: 'info',
      recommendedAction: 'Continue current monitoring schedule.'
    });
  }
  
  return insights;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const input: FusionInput = await req.json();
    const { patientId, admissionId, deviceObservations, vitalfusionScreening, computeDigitalTwin, computeStabilityIndex, generateInsights: shouldGenerateInsights } = input;

    if (!patientId) {
      return new Response(JSON.stringify({ error: 'patientId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const startTime = Date.now();

    // Fetch patient baseline from vitalfusion_v2_calibration
    const { data: calibrationData } = await supabase
      .from('vitalfusion_v2_calibration')
      .select('anchor_data, confidence_score')
      .eq('user_id', patientId)
      .eq('source', 'profile')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    // Extract baseline from anchor_data for backward compatibility
    const baseline = calibrationData?.anchor_data ? {
      baseline_vitals: calibrationData.anchor_data.baseline_vitals || calibrationData.anchor_data,
      baseline_biomarkers: calibrationData.anchor_data.baseline_biomarkers || {}
    } : null;

    // Perform fusion
    const { fusedState, concordanceScores } = fuseObservations(
      deviceObservations || [],
      vitalfusionScreening
    );

    // Calculate drift indicators
    const driftIndicators: Record<string, any> = {};
    if (deviceObservations && deviceObservations.length > 3) {
      const hrValues = deviceObservations
        .filter(o => o.parameter_code === '8867-4' || o.parameter_code === 'heart_rate')
        .map(o => parseFloat(o.value));
      if (hrValues.length > 3 && baseline?.baseline_vitals?.heartRate) {
        driftIndicators.heartRate = detectDrift(hrValues, baseline.baseline_vitals.heartRate);
      }
    }

    // Store fusion result
    const { data: fusionResult, error: fusionError } = await supabase
      .from('monitoring_fusion_results')
      .insert({
        patient_id: patientId,
        admission_id: admissionId,
        device_observation_ids: deviceObservations?.map(o => o.id) || [],
        vitalfusion_result_id: vitalfusionScreening?.id,
        fused_state: fusedState,
        concordance_scores: concordanceScores,
        drift_indicators: driftIndicators,
        fusion_confidence: Object.values(concordanceScores).length > 0
          ? (Object.values(concordanceScores) as number[]).reduce((a, b) => a + b, 0) / Object.values(concordanceScores).length
          : 0.7,
        fusion_method: 'weighted_average',
        processing_time_ms: Date.now() - startTime
      })
      .select()
      .single();

    if (fusionError) {
      console.error('Error storing fusion result:', fusionError);
    }

    let stabilityData = null;
    let insights: any[] = [];

    // Calculate stability index if requested
    if (computeStabilityIndex !== false) {
      stabilityData = calculateStabilityIndex(fusedState, concordanceScores, baseline?.baseline_vitals);
      
      const { error: stabilityError } = await supabase
        .from('monitoring_stability_index')
        .insert({
          patient_id: patientId,
          admission_id: admissionId,
          stability_score: stabilityData.stabilityScore,
          vitals_stability_score: stabilityData.vitalsStabilityScore,
          biomarker_trend_score: stabilityData.biomarkerTrendScore,
          validation_concordance_score: stabilityData.validationConcordanceScore,
          device_reliability_score: stabilityData.deviceReliabilityScore,
          baseline_deviation_penalty: stabilityData.baselineDeviationPenalty,
          contributing_factors: stabilityData.contributingFactors,
          trend_direction: stabilityData.trendDirection,
          risk_level: stabilityData.riskLevel
        });

      if (stabilityError) {
        console.error('Error storing stability index:', stabilityError);
      }
    }

    // Generate insights if requested
    if (shouldGenerateInsights !== false && stabilityData) {
      insights = generateInsights(fusedState, stabilityData);
      
      for (const insight of insights) {
        const { error: insightError } = await supabase
          .from('monitoring_insight_moments')
          .insert({
            patient_id: patientId,
            admission_id: admissionId,
            title: insight.title,
            description: insight.description,
            insight_type: insight.insightType,
            supporting_signals: insight.supportingSignals,
            severity: insight.severity,
            recommended_action: insight.recommendedAction
          });

        if (insightError) {
          console.error('Error storing insight:', insightError);
        }
      }
    }

    // Generate digital twin snapshot if requested
    let digitalTwin = null;
    if (computeDigitalTwin) {
      const physiologyVector = {
        cardiovascular: {
          heartRate: fusedState.heartRate.value,
          bloodPressure: fusedState.bloodPressure,
          hrv: vitalfusionScreening?.vitals?.hrv || null
        },
        respiratory: {
          spo2: fusedState.spo2.value,
          respiratoryRate: fusedState.respiratoryRate.value
        },
        metabolic: {
          glucose: fusedState.glucose.value,
          temperature: fusedState.temperature.value
        }
      };

      const baselineDeviations: Record<string, number> = {};
      if (baseline?.baseline_vitals) {
        if (baseline.baseline_vitals.heartRate) {
          baselineDeviations.heartRate = (fusedState.heartRate.value - baseline.baseline_vitals.heartRate) / baseline.baseline_vitals.heartRate;
        }
        if (baseline.baseline_vitals.spo2) {
          baselineDeviations.spo2 = (fusedState.spo2.value - baseline.baseline_vitals.spo2) / baseline.baseline_vitals.spo2;
        }
      }

      const riskPredictions = {
        '6h': stabilityData ? Math.max(0, stabilityData.stabilityScore - 5) : null,
        '12h': stabilityData ? Math.max(0, stabilityData.stabilityScore - 10) : null,
        '24h': stabilityData ? Math.max(0, stabilityData.stabilityScore - 15) : null
      };

      const { data: dtSnapshot, error: dtError } = await supabase
        .from('monitoring_digital_twin_snapshots')
        .insert({
          patient_id: patientId,
          admission_id: admissionId,
          physiology_state_vector: physiologyVector,
          baseline_deviations: baselineDeviations,
          risk_predictions: riskPredictions,
          vitalfusion_screening_id: vitalfusionScreening?.id,
          device_observation_ids: deviceObservations?.map(o => o.id) || [],
          confidence_score: fusionResult?.fusion_confidence || 0.7
        })
        .select()
        .single();

      if (dtError) {
        console.error('Error storing digital twin:', dtError);
      } else {
        digitalTwin = dtSnapshot;
      }
    }

    const processingTime = Date.now() - startTime;

    return new Response(JSON.stringify({
      success: true,
      fusionResult: {
        id: fusionResult?.id,
        fusedState,
        concordanceScores,
        driftIndicators,
        fusionConfidence: fusionResult?.fusion_confidence
      },
      stabilityIndex: stabilityData,
      insights,
      digitalTwin,
      processingTimeMs: processingTime
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('VitalFusion Fusion Engine error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
