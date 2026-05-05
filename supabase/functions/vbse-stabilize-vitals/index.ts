/**
 * Vital Baseline & Stability Engine (VBSE) Edge Function
 * Shared stabilization service for ABSE and VFSE
 * Ensures all vitals are stable, coherent, and device-independent
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VBSEInput {
  userId: string;
  scanId?: string;
  sourceService: 'ABSE' | 'VFSE';
  deviceId: string;
  rawVitals: {
    hr: number;
    hrv?: number;
    br?: number;
    bp_proxy?: number;
    spo2_proxy?: number;
    stress?: number;
    fatigue?: number;
    temperature?: number;
    perfusion?: number;
  };
  environment?: {
    motionIndex?: number;
    illuminationIndex?: number;
    roiStability?: number;
    faceLandmarkJitter?: number;
    shadowFactor?: number;
  };
  deviceMetadata?: {
    manufacturer?: string;
    model?: string;
    fps?: number;
  };
}

interface StabilizedVitals {
  hr: number;
  hrv: number;
  br: number;
  bp_proxy: number | null;
  spo2_proxy: number | null;
  stress_index: number;
  fatigue_score: number;
  temperature_proxy: number;
  perfusion_quality: number;
  coherence_score: number;
  stability_score: number;
  confidence_score: number;
}

interface VBSEOutput {
  stabilizedVitals: StabilizedVitals;
  corrections: {
    coherence: string[];
    temporal: string[];
    device: string[];
  };
  processingMetadata: {
    baselineInfluence: number;
    environmentPenalty: number;
    vbseVersion: string;
    processingTimeMs: number;
  };
}

// ==========================================
// KALMAN FILTER
// ==========================================
class KalmanFilter {
  private x: number;
  private p: number;
  private q: number;
  private r: number;

  constructor(initial: number, processNoise = 0.1, measurementNoise = 0.5) {
    this.x = initial;
    this.p = 1.0;
    this.q = processNoise;
    this.r = measurementNoise;
  }

  update(measurement: number): number {
    const xPred = this.x;
    const pPred = this.p + this.q;
    const k = pPred / (pPred + this.r);
    this.x = xPred + k * (measurement - xPred);
    this.p = (1 - k) * pPred;
    return this.x;
  }
}

// ==========================================
// EMA CALCULATION
// ==========================================
function ema(current: number, previous: number | null, alpha: number): number {
  if (previous === null) return current;
  return alpha * current + (1 - alpha) * previous;
}

// ==========================================
// PHYSIOLOGICAL CLAMPING
// ==========================================
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// ==========================================
// CROSS-SIGNAL COHERENCE ENGINE
// ==========================================
interface CoherenceResult {
  vitals: {
    hr: number;
    hrv: number;
    br: number;
    spo2: number;
    stress: number;
    fatigue: number;
    temp: number;
    perfusion: number;
  };
  corrections: string[];
  coherenceScore: number;
}

function applyCoherenceRules(
  hr: number,
  hrv: number,
  br: number,
  spo2: number,
  stress: number,
  fatigue: number,
  temp: number,
  perfusion: number
): CoherenceResult {
  const corrections: string[] = [];
  let correctedHR = hr;
  let correctedHRV = hrv;
  let correctedBR = br;
  let correctedSpO2 = spo2;
  let correctedStress = stress;
  let correctedFatigue = fatigue;
  let correctedTemp = temp;
  let correctedPerfusion = perfusion;

  // Rule 1: HR ↔ HRV inverse relationship
  // HRV should decrease as HR increases
  const expectedHRV = Math.max(15, 120 - (hr - 60) * 1.2);
  if (hrv > expectedHRV * 1.4) {
    correctedHRV = expectedHRV * 1.15;
    corrections.push('HR_HRV_Inverse');
  }

  // Rule 2: HR ↔ BR coupling
  // Higher HR → slightly higher BR
  const expectedBR = 12 + (hr - 70) * 0.08;
  if (Math.abs(br - expectedBR) > 5) {
    correctedBR = br * 0.7 + expectedBR * 0.3;
    corrections.push('HR_BR_Coupling');
  }

  // Rule 3: Perfusion ↔ SpO2 coupling
  // Poor perfusion degrades SpO2
  if (perfusion < 0.4 && spo2 > 97) {
    correctedSpO2 = 95 + perfusion * 5;
    corrections.push('Perfusion_SpO2');
  }

  // Rule 4: Stress ↔ HRV inverse
  if (stress > 60 && hrv > 50) {
    correctedHRV = Math.max(20, hrv * (1 - stress * 0.005));
    corrections.push('Stress_HRV');
  }

  // Rule 5: Temperature ↔ HR coupling
  // 1°C rise ≈ +10 bpm
  if (temp > 37.5 && hr < 80) {
    correctedHR = hr + (temp - 37) * 8;
    corrections.push('Temp_HR');
  }

  // Rule 6: High stress → higher fatigue
  if (stress > 70 && fatigue < 40) {
    correctedFatigue = fatigue * 0.6 + stress * 0.4;
    corrections.push('Stress_Fatigue');
  }

  // Physiological range clamping
  correctedHR = clamp(correctedHR, 40, 180);
  correctedHRV = clamp(correctedHRV, 5, 200);
  correctedBR = clamp(correctedBR, 6, 40);
  correctedSpO2 = clamp(correctedSpO2, 94, 100); // Camera rPPG cannot reliably measure <94% - floor at 94%
  correctedStress = clamp(correctedStress, 0, 100);
  correctedFatigue = clamp(correctedFatigue, 0, 100);
  correctedTemp = clamp(correctedTemp, 35, 42);
  correctedPerfusion = clamp(correctedPerfusion, 0, 1);

  // Calculate coherence score
  const coherenceScore = Math.max(0.3, 1 - corrections.length * 0.12);

  return {
    vitals: {
      hr: correctedHR,
      hrv: correctedHRV,
      br: correctedBR,
      spo2: correctedSpO2,
      stress: correctedStress,
      fatigue: correctedFatigue,
      temp: correctedTemp,
      perfusion: correctedPerfusion,
    },
    corrections,
    coherenceScore,
  };
}

// ==========================================
// BASELINE INFLUENCE (BAYESIAN PRIOR)
// ==========================================
function applyBaselinePrior(
  rawValue: number,
  baseline: number | null,
  variance: number | null,
  priorStrength: number = 0.3
): { value: number; influence: number } {
  if (!baseline || !variance) {
    return { value: rawValue, influence: 0 };
  }

  const deviation = Math.abs(rawValue - baseline);
  const normalizedDev = deviation / (variance + 0.1);
  
  // Trust raw more if deviation is expected, trust baseline more if stable
  const rawWeight = Math.min(1, normalizedDev * 0.4);
  const baselineWeight = (1 - rawWeight) * priorStrength;
  
  const blendedValue = rawValue * (1 - baselineWeight) + baseline * baselineWeight;
  
  return { value: blendedValue, influence: baselineWeight };
}

// ==========================================
// DEVICE NORMALIZATION
// ==========================================
function applyDeviceCorrections(
  vitals: Record<string, number>,
  deviceProfile: any
): { correctedVitals: Record<string, number>; corrections: string[] } {
  const corrections: string[] = [];
  const corrected = { ...vitals };

  if (!deviceProfile) {
    return { correctedVitals: corrected, corrections: [] };
  }

  // Rolling shutter HR variability correction
  if (deviceProfile.rolling_shutter_compensation > 0) {
    corrected.hr = corrected.hr * (1 - deviceProfile.rolling_shutter_compensation * 0.02);
    corrections.push('RollingShutterHR');
  }

  // Low FPS BR correction
  if (deviceProfile.fps_br_correction_factor !== 1.0) {
    corrected.br = corrected.br * deviceProfile.fps_br_correction_factor;
    corrections.push('FPS_BR_Correction');
  }

  // Pulse amplitude BP proxy correction
  if (deviceProfile.bp_proxy_drift_correction !== 0) {
    corrected.bp_proxy = (corrected.bp_proxy || 120) + deviceProfile.bp_proxy_drift_correction;
    corrections.push('BP_Drift_Correction');
  }

  return { correctedVitals: corrected, corrections };
}

// ==========================================
// TEMPORAL STABILITY (JUMP LIMITING)
// ==========================================
function applyJumpLimits(
  current: number,
  previous: number | null,
  maxJump: number,
  hasMotion: boolean
): { value: number; limited: boolean } {
  if (previous === null || hasMotion) {
    return { value: current, limited: false };
  }

  const jump = Math.abs(current - previous);
  if (jump > maxJump) {
    const direction = current > previous ? 1 : -1;
    return { value: previous + direction * maxJump, limited: true };
  }

  return { value: current, limited: false };
}

// ==========================================
// ENVIRONMENT PENALTY
// ==========================================
function calculateEnvironmentPenalty(env: VBSEInput['environment']): number {
  if (!env) return 0;

  const motionPenalty = (env.motionIndex ?? 0) * 0.3;
  const illuminationPenalty = (1 - (env.illuminationIndex ?? 0.8)) * 0.2;
  const roiPenalty = (1 - (env.roiStability ?? 0.8)) * 0.25;
  const jitterPenalty = (env.faceLandmarkJitter ?? 0) * 0.15;
  const shadowPenalty = (env.shadowFactor ?? 0) * 0.1;

  return Math.min(0.6, motionPenalty + illuminationPenalty + roiPenalty + jitterPenalty + shadowPenalty);
}

// ==========================================
// MAIN HANDLER
// ==========================================
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const input: VBSEInput = await req.json();
    console.log('🔧 VBSE: Processing for', input.sourceService, '- User:', input.userId);

    // Log start (skip debug_logs table - use console logging only)
    console.log('📊 VBSE Input:', { userId: input.userId, scanId: input.scanId, rawVitals: input.rawVitals });

    // 1. GET OR CREATE USER BASELINE (using vitalfusion_v2_calibration)
    let { data: calibrationData } = await supabase
      .from('vitalfusion_v2_calibration')
      .select('*')
      .eq('user_id', input.userId)
      .eq('source', 'vbse_baseline')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Extract baseline from anchor_data or use defaults
    const baseline = calibrationData?.anchor_data ? {
      hr_resting_baseline: calibrationData.anchor_data.hr_resting_baseline ?? 70,
      hr_resting_variance: calibrationData.anchor_data.hr_resting_variance ?? 5,
      hrv_rmssd_baseline: calibrationData.anchor_data.hrv_rmssd_baseline ?? 40,
      hrv_variance: calibrationData.anchor_data.hrv_variance ?? 10,
      br_resting_baseline: calibrationData.anchor_data.br_resting_baseline ?? 14,
      br_variance: calibrationData.anchor_data.br_variance ?? 2,
      stress_baseline: calibrationData.anchor_data.stress_baseline ?? 30,
      fatigue_baseline: calibrationData.anchor_data.fatigue_baseline ?? 25,
      temp_baseline: calibrationData.anchor_data.temp_baseline ?? 36.6,
      perfusion_baseline: calibrationData.anchor_data.perfusion_baseline ?? 0.6,
      baseline_confidence: (calibrationData?.anchor_data as any)?.baseline_confidence ?? 0.3,
    } : {
      hr_resting_baseline: 70,
      hr_resting_variance: 5,
      hrv_rmssd_baseline: 40,
      hrv_variance: 10,
      br_resting_baseline: 14,
      br_variance: 2,
      stress_baseline: 30,
      fatigue_baseline: 25,
      temp_baseline: 36.6,
      perfusion_baseline: 0.6,
      baseline_confidence: 0.3,
    };

    // Create initial calibration if none exists
    if (!calibrationData) {
      await supabase
        .from('vitalfusion_v2_calibration')
        .insert({
          user_id: input.userId,
          source: 'vbse_baseline',
          anchor_data: baseline,
          is_active: true
        });
    }

    // 2. DEVICE PROFILE - Use in-memory defaults (no longer using vbse_device_signal_profiles table)
    const deviceProfile = {
      rolling_shutter_compensation: 0,
      fps_br_correction_factor: 1.0,
      bp_proxy_drift_correction: 0
    };
    console.log('📱 Using default device profile for:', input.deviceId);

    // 3. APPLY BASELINE PRIORS
    const priorStrength = baseline.baseline_confidence || 0.3;
    
    const hrPrior = applyBaselinePrior(
      input.rawVitals.hr,
      baseline.hr_resting_baseline,
      baseline.hr_resting_variance,
      priorStrength
    );
    const hrvPrior = applyBaselinePrior(
      input.rawVitals.hrv ?? 40,
      baseline.hrv_rmssd_baseline,
      10,
      priorStrength
    );
    const brPrior = applyBaselinePrior(
      input.rawVitals.br ?? 14,
      baseline.br_resting_baseline,
      baseline.br_variance,
      priorStrength
    );

    // 4. APPLY COHERENCE RULES
    const coherenceResult = applyCoherenceRules(
      hrPrior.value,
      hrvPrior.value,
      brPrior.value,
      input.rawVitals.spo2_proxy ?? 98,
      input.rawVitals.stress ?? 30,
      input.rawVitals.fatigue ?? 25,
      input.rawVitals.temperature ?? 36.6,
      input.rawVitals.perfusion ?? 0.6
    );

    // 5. USE IN-MEMORY TEMPORAL FILTER STATES (no longer using vbse_temporal_filters table)
    const signalNames = ['HR', 'HRV', 'BR', 'SpO2', 'Stress', 'Fatigue'];
    const filterStates: Record<string, any> = {};

    // Initialize with current coherence values (ephemeral per-request)
    for (const signal of signalNames) {
      const initialValue = signal === 'HR' ? coherenceResult.vitals.hr :
                         signal === 'HRV' ? coherenceResult.vitals.hrv :
                         signal === 'BR' ? coherenceResult.vitals.br :
                         signal === 'SpO2' ? coherenceResult.vitals.spo2 :
                         signal === 'Stress' ? coherenceResult.vitals.stress :
                         coherenceResult.vitals.fatigue;
      filterStates[signal] = { kalman_state: initialValue, ema_short: initialValue };
    }

    // 6. APPLY TEMPORAL FILTERING
    const hasMotion = (input.environment?.motionIndex ?? 0) > 0.4;
    const temporalCorrections: string[] = [];

    // v6.9.0: Increased EMA alpha (0.3→0.6) and jump limits for more responsive HR/RR
    // Kalman + EMA for HR
    const kalmanHR = new KalmanFilter(filterStates['HR'].kalman_state || 70);
    let stableHR = kalmanHR.update(coherenceResult.vitals.hr);
    const hrJump = applyJumpLimits(stableHR, filterStates['HR'].ema_short, 12, hasMotion); // 6→12 BPM jump limit
    if (hrJump.limited) temporalCorrections.push('HR_JumpLimit');
    stableHR = ema(hrJump.value, filterStates['HR'].ema_short, 0.6); // 0.3→0.6 alpha

    // Kalman + EMA for HRV
    const kalmanHRV = new KalmanFilter(filterStates['HRV'].kalman_state || 40);
    let stableHRV = kalmanHRV.update(coherenceResult.vitals.hrv);
    const hrvJump = applyJumpLimits(stableHRV, filterStates['HRV'].ema_short, 20, hasMotion); // 15→20 ms jump limit
    if (hrvJump.limited) temporalCorrections.push('HRV_JumpLimit');
    stableHRV = ema(hrvJump.value, filterStates['HRV'].ema_short, 0.5); // 0.3→0.5 alpha

    // Kalman + EMA for BR (RR)
    const kalmanBR = new KalmanFilter(filterStates['BR'].kalman_state || 14);
    let stableBR = kalmanBR.update(coherenceResult.vitals.br);
    const brJump = applyJumpLimits(stableBR, filterStates['BR'].ema_short, 6, hasMotion); // 4→6 breaths/min jump limit
    if (brJump.limited) temporalCorrections.push('BR_JumpLimit');
    stableBR = ema(brJump.value, filterStates['BR'].ema_short, 0.6); // 0.3→0.6 alpha

    // EMA for other signals (slightly increased alpha for responsiveness)
    const stableSpO2 = ema(coherenceResult.vitals.spo2, filterStates['SpO2']?.ema_short, 0.35); // 0.2→0.35
    const stableStress = ema(coherenceResult.vitals.stress, filterStates['Stress']?.ema_short, 0.4); // 0.25→0.4
    const stableFatigue = ema(coherenceResult.vitals.fatigue, filterStates['Fatigue']?.ema_short, 0.4); // 0.25→0.4

    // 7. APPLY DEVICE CORRECTIONS
    const deviceResult = applyDeviceCorrections(
      { hr: stableHR, hrv: stableHRV, br: stableBR, bp_proxy: input.rawVitals.bp_proxy || 120 },
      deviceProfile
    );

    // 8. SKIP TEMPORAL FILTER STATE PERSISTENCE (now ephemeral in-memory only)
    // Previously updated vbse_temporal_filters - no longer needed

    // 9. UPDATE USER BASELINE in vitalfusion_v2_calibration (slow rolling update)
    const baselineAlpha = 0.05;
    const rolling7dayHR = [...((baseline as any).rolling_7day_hr || []), deviceResult.correctedVitals.hr].slice(-7);
    const rolling7dayHRV = [...((baseline as any).rolling_7day_hrv || []), deviceResult.correctedVitals.hrv].slice(-7);
    const rolling7dayBR = [...((baseline as any).rolling_7day_br || []), deviceResult.correctedVitals.br].slice(-7);

    const updatedAnchorData = {
      ...baseline,
      hr_resting_baseline: ema(deviceResult.correctedVitals.hr, baseline.hr_resting_baseline, baselineAlpha),
      hrv_rmssd_baseline: ema(deviceResult.correctedVitals.hrv, baseline.hrv_rmssd_baseline, baselineAlpha),
      br_resting_baseline: ema(deviceResult.correctedVitals.br, baseline.br_resting_baseline, baselineAlpha),
      stress_baseline: ema(stableStress, baseline.stress_baseline, baselineAlpha),
      fatigue_baseline: ema(stableFatigue, baseline.fatigue_baseline, baselineAlpha),
      rolling_7day_hr: rolling7dayHR,
      rolling_7day_hrv: rolling7dayHRV,
      rolling_7day_br: rolling7dayBR,
      total_scans: ((baseline as any).total_scans || 0) + 1,
      baseline_confidence: Math.min(1, (baseline.baseline_confidence || 0.3) + 0.02),
      last_scan_date: new Date().toISOString(),
    };

    if (calibrationData) {
      await supabase
        .from('vitalfusion_v2_calibration')
        .update({ anchor_data: updatedAnchorData })
        .eq('id', calibrationData.id);
    }

    // 10. CALCULATE QUALITY SCORES
    const envPenalty = calculateEnvironmentPenalty(input.environment);
    const stabilityScore = Math.max(0.3, 1 - temporalCorrections.length * 0.1 - envPenalty * 0.3);
    const confidenceScore = (coherenceResult.coherenceScore * 0.4 + stabilityScore * 0.4 + (1 - envPenalty) * 0.2);

    const processingTimeMs = Date.now() - startTime;

    // 11. STORE STABILIZED RESULT
    const finalHR = Math.round(deviceResult.correctedVitals.hr);
    const finalHRV = Math.round(deviceResult.correctedVitals.hrv);
    const finalBR = Math.round(deviceResult.correctedVitals.br);

    // v2: Store stabilized vitals in vitalfusion_v2_outputs (not legacy vbse_stabilized_vitals)
    if (input.scanId) {
      const outputs = [
        { scan_id: input.scanId, metric_type: 'heart_rate', value: finalHR, confidence_score: confidenceScore, display_eligibility: 'numeric' },
        { scan_id: input.scanId, metric_type: 'hrv', value: finalHRV, confidence_score: confidenceScore, display_eligibility: 'numeric' },
        { scan_id: input.scanId, metric_type: 'respiratory_rate', value: finalBR, confidence_score: confidenceScore, display_eligibility: 'numeric' },
        { scan_id: input.scanId, metric_type: 'spo2', value: Math.round(stableSpO2), confidence_score: confidenceScore, display_eligibility: 'numeric' },
        { scan_id: input.scanId, metric_type: 'stress', value: Math.round(stableStress), confidence_score: confidenceScore, display_eligibility: 'numeric' },
        { scan_id: input.scanId, metric_type: 'fatigue', value: Math.round(stableFatigue), confidence_score: confidenceScore, display_eligibility: 'numeric' },
      ];
      
      if (deviceResult.correctedVitals.bp_proxy) {
        outputs.push({ scan_id: input.scanId, metric_type: 'bp_proxy', value: deviceResult.correctedVitals.bp_proxy, confidence_score: confidenceScore, display_eligibility: 'trend_only' });
      }
      
      await supabase.from('vitalfusion_v2_outputs').insert(outputs);
      console.log('📊 [VBSE v2] Stored', outputs.length, 'outputs to vitalfusion_v2_outputs');
    }

    // Prepare output
    const output: VBSEOutput = {
      stabilizedVitals: {
        hr: finalHR,
        hrv: finalHRV,
        br: finalBR,
        bp_proxy: deviceResult.correctedVitals.bp_proxy || null,
        spo2_proxy: Math.round(stableSpO2),
        stress_index: Math.round(stableStress),
        fatigue_score: Math.round(stableFatigue),
        temperature_proxy: Number(coherenceResult.vitals.temp.toFixed(1)),
        perfusion_quality: Number(coherenceResult.vitals.perfusion.toFixed(2)),
        coherence_score: Number(coherenceResult.coherenceScore.toFixed(3)),
        stability_score: Number(stabilityScore.toFixed(3)),
        confidence_score: Number(confidenceScore.toFixed(3)),
      },
      corrections: {
        coherence: coherenceResult.corrections,
        temporal: temporalCorrections,
        device: deviceResult.corrections,
      },
      processingMetadata: {
        baselineInfluence: hrPrior.influence,
        environmentPenalty: envPenalty,
        vbseVersion: '1.0.0',
        processingTimeMs,
      },
    };

    console.log('✅ VBSE: Stabilization complete in', processingTimeMs, 'ms');

    return new Response(JSON.stringify(output), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ VBSE Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'VBSE processing failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
