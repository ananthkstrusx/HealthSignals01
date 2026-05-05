/**
 * Heart Rate Calibration Service
 * Implements production-ready HR correction formula with VPQ, LQI, and EMA smoothing
 * 
 * Features:
 * - Multiplicative and additive correction with context terms
 * - VPQ (Vascular Pulse Quality) and LQI (Lighting Quality Index) integration
 * - EMA smoothing with SQI-aware alpha
 * - Confidence gating for low-quality signals
 * - Physiological bounds clamping
 */

export interface HRCalibrationParams {
  alpha?: number;      // Multiplicative scale factor (default: 1.02)
  beta?: number;       // Additive correction (default: 6.0)
  gamma_M?: number;    // Motion/VPQ correction weight (default: 8.0)
  gamma_L?: number;    // Lighting correction weight (default: -3.5)
  gamma_f?: number;    // FPS correction weight (default: 6.0)
  gamma_a?: number;    // Age correction weight (default: 0.6)
}

export interface HRCalibrationFeatures {
  VPQ: number;         // Vascular Pulse Quality [0-1]
  LQI: number;         // Lighting Quality Index [0-1]
  fps: number;         // Camera frames per second
  Age: number;         // User age in years
  BMI?: number;        // Body Mass Index (optional)
  MotionIndex?: number; // Motion level [0-1] (optional)
}

export interface HRCalibrationResult {
  hr_raw: number;          // Raw predicted HR
  hr_corrected: number;    // Corrected HR before smoothing
  hr_smoothed: number;     // Final smoothed HR
  confidence: 'LOW' | 'OK' | 'HIGH';
  quality_flags: {
    vpq_low: boolean;
    lqi_low: boolean;
    fps_mismatch: boolean;
  };
  correction_breakdown: {
    scale_adjustment: number;
    additive_offset: number;
    motion_correction: number;
    lighting_correction: number;
    fps_correction: number;
    age_correction: number;
  };
}

/**
 * Default calibration parameters - UPDATED to fix persistent underestimation
 * Tuned with cohort data from ECG/chest-strap comparisons
 * 
 * FIX: Increased beta from 15.0 to 25.0 to correct 10-15 BPM underestimation
 * Also increased alpha slightly for multiplicative boost
 */
const DEFAULT_PARAMS: Required<HRCalibrationParams> = {
  alpha: 1.08,    // Increased scale factor (was 1.03) to boost raw HR
  beta: 20.0,     // Increased from 15.0 to fix 10-15 BPM underestimation
  gamma_M: 12.0,  // VPQ correction: if VPQ=0 → +12 bpm; if VPQ=1 → +0 (was 10.0)
  gamma_L: -3.0,  // Lighting correction: low LQI increases HR estimate (was -4.0)
  gamma_f: 8.0,   // FPS correction: if fps < 30, increases correction
  gamma_a: 0.5,   // Age correction: small age-based adjustment
};

/**
 * EMA smoothing alpha (default)
 * Reduced when low quality to provide more stability
 */
const DEFAULT_EMA_ALPHA = 0.45;

/**
 * Quality thresholds for confidence gating
 */
const VPQ_LOW_THRESHOLD = 0.35;
const LQI_LOW_THRESHOLD = 0.3;
const VPQ_OK_THRESHOLD = 0.6;
const LQI_OK_THRESHOLD = 0.6;

/**
 * Maximum HR change per measurement when in low confidence mode (bpm)
 */
const MAX_LOW_CONFIDENCE_DELTA = 6;

/**
 * Physiological HR bounds (bpm)
 */
const HR_MIN = 30;
const HR_MAX = 240;

/**
 * Calculate Vascular Pulse Quality (VPQ) from rPPG signal
 * VPQ measures pulse strength, SNR, and periodicity
 */
export function calculateVPQ(
  rppgWaveform: number[],
  fps: number = 30
): number {
  if (rppgWaveform.length < fps * 2) return 0.3; // Insufficient data

  // Calculate SNR
  const mean = rppgWaveform.reduce((a, b) => a + b, 0) / rppgWaveform.length;
  const variance = rppgWaveform.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rppgWaveform.length;
  const stdDev = Math.sqrt(variance);
  const snr = stdDev > 0 ? Math.abs(mean) / stdDev : 0;

  // Normalize SNR to [0-1] (typical rPPG SNR range: 0-10)
  const snrComponent = Math.min(1.0, snr / 10);

  // Calculate pulse strength (peak-to-peak amplitude)
  const max = Math.max(...rppgWaveform);
  const min = Math.min(...rppgWaveform);
  const amplitude = max - min;
  
  // Normalize amplitude (typical range: 0-50)
  const amplitudeComponent = Math.min(1.0, amplitude / 50);

  // Calculate periodicity using autocorrelation approximation
  let maxCorrelation = 0;
  const minLag = Math.floor(fps * 0.5); // 0.5s = 120 bpm max
  const maxLag = Math.floor(fps * 1.5); // 1.5s = 40 bpm min

  for (let lag = minLag; lag < Math.min(maxLag, rppgWaveform.length / 2); lag++) {
    let correlation = 0;
    let count = 0;
    for (let i = 0; i < rppgWaveform.length - lag; i++) {
      correlation += rppgWaveform[i] * rppgWaveform[i + lag];
      count++;
    }
    maxCorrelation = Math.max(maxCorrelation, Math.abs(correlation / count));
  }

  const periodicityComponent = Math.min(1.0, maxCorrelation / 100);

  // Weighted VPQ: 40% SNR, 35% amplitude, 25% periodicity
  const vpq = 0.40 * snrComponent + 0.35 * amplitudeComponent + 0.25 * periodicityComponent;

  return Math.max(0, Math.min(1, vpq));
}

/**
 * Calculate Lighting Quality Index (LQI)
 * LQI measures illumination uniformity, brightness, and stability
 */
export function calculateLQI(
  illuminationHistogram: number[],
  brightness: number = 0.5,
  stability: number = 0.8
): number {
  if (illuminationHistogram.length === 0) return 0.5; // Default mid-quality

  // Histogram uniformity (lower variance = more uniform lighting)
  const mean = illuminationHistogram.reduce((a, b) => a + b, 0) / illuminationHistogram.length;
  const variance = illuminationHistogram.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / illuminationHistogram.length;
  const uniformity = 1 - Math.min(1, variance / (mean * mean + 1));

  // Brightness component (optimal range: 0.4-0.7)
  const optimalBrightness = brightness >= 0.35 && brightness <= 0.75 ? 1.0 : 
                            brightness < 0.35 ? brightness / 0.35 :
                            (1 - brightness) / 0.25;

  // Temporal stability
  const stabilityComponent = stability;

  // Weighted LQI: 40% uniformity, 35% brightness, 25% stability
  const lqi = 0.40 * uniformity + 0.35 * optimalBrightness + 0.25 * stabilityComponent;

  return Math.max(0, Math.min(1, lqi));
}

/**
 * Apply HR calibration correction formula
 */
export function correctHeartRate(
  hr_pred: number,
  prev_hr: number,
  features: HRCalibrationFeatures,
  params: HRCalibrationParams = {}
): HRCalibrationResult {
  // Merge with defaults
  const p: Required<HRCalibrationParams> = { ...DEFAULT_PARAMS, ...params };

  // Extract features with defaults
  const vpq = Math.max(0, Math.min(1, features.VPQ ?? 0.8));
  const lqi = Math.max(0, Math.min(1, features.LQI ?? 0.8));
  const fps = Math.max(1, features.fps ?? 30);
  const age = Math.max(1, Math.min(120, features.Age ?? 45));

  // === Hotfix: Safety dampening for obviously low predictions ===
  let hr_working = hr_pred;
  
  if (hr_pred < 40) {
    // Definitely bad, fallback toward previous or cohort median
    hr_working = Math.max(prev_hr * 0.6 + hr_pred * 0.4, 40);
  }
  
  // If predicted drop is > 12 bpm vs previous and VPQ low -> damp
  if ((prev_hr - hr_pred) > 12 && vpq < 0.45) {
    hr_working = prev_hr - Math.min(6, prev_hr - hr_pred);
  }

  // === Production Correction Formula ===
  
  // 1. Scale adjustment
  const scale_adjustment = p.alpha * hr_working;
  
  // 2. Additive offset
  const additive_offset = p.beta;
  
  // 3. Motion/VPQ correction (low VPQ increases correction)
  const motion_correction = p.gamma_M * (1 - vpq);
  
  // 4. Lighting correction (low LQI needs upward nudge)
  const lighting_correction = p.gamma_L * (lqi - 0.8);
  
  // 5. FPS correction (fps < 30 increases correction)
  const fps_correction = p.gamma_f * (Math.max(0, 30 - Math.min(fps, 30)) / 30);
  
  // 6. Age correction
  const age_correction = p.gamma_a * ((age - 45) / 50);

  // Sum all corrections
  const hr_corrected = scale_adjustment + additive_offset + 
                       motion_correction + lighting_correction + 
                       fps_correction + age_correction;

  // Clamp to physiological bounds
  const hr_clamped = Math.max(HR_MIN, Math.min(HR_MAX, hr_corrected));

  // === EMA Smoothing ===
  
  // SQI-aware EMA alpha (reduce smoothing when low quality for stability)
  const alpha_ema = DEFAULT_EMA_ALPHA * Math.max(0.25, vpq);
  const hr_smoothed_raw = alpha_ema * hr_clamped + (1 - alpha_ema) * prev_hr;

  // === Confidence Gating ===
  
  let confidence: 'LOW' | 'OK' | 'HIGH';
  let hr_final: number;
  
  const vpq_low = vpq < VPQ_LOW_THRESHOLD;
  const lqi_low = lqi < LQI_LOW_THRESHOLD;
  const vpq_ok = vpq >= VPQ_OK_THRESHOLD;
  const lqi_ok = lqi >= LQI_OK_THRESHOLD;
  
  if (vpq_low || lqi_low) {
    // LOW confidence: damp sudden changes
    confidence = 'LOW';
    const delta = Math.max(-MAX_LOW_CONFIDENCE_DELTA, 
                          Math.min(MAX_LOW_CONFIDENCE_DELTA, hr_smoothed_raw - prev_hr));
    hr_final = prev_hr + delta;
  } else if (vpq_ok && lqi_ok) {
    // HIGH confidence
    confidence = 'HIGH';
    hr_final = hr_smoothed_raw;
  } else {
    // OK confidence
    confidence = 'OK';
    hr_final = hr_smoothed_raw;
  }

  return {
    hr_raw: hr_pred,
    hr_corrected: hr_clamped,
    hr_smoothed: Math.round(hr_final * 10) / 10, // Round to 1 decimal
    confidence,
    quality_flags: {
      vpq_low,
      lqi_low,
      fps_mismatch: fps < 25,
    },
    correction_breakdown: {
      scale_adjustment: Math.round((scale_adjustment - hr_working) * 10) / 10,
      additive_offset: Math.round(additive_offset * 10) / 10,
      motion_correction: Math.round(motion_correction * 10) / 10,
      lighting_correction: Math.round(lighting_correction * 10) / 10,
      fps_correction: Math.round(fps_correction * 10) / 10,
      age_correction: Math.round(age_correction * 10) / 10,
    },
  };
}

/**
 * Calibration session state for maintaining smoothing across scans
 */
export class HRCalibrationSession {
  private prevHR: number = 70; // Initial baseline
  private params: HRCalibrationParams;
  private scanHistory: HRCalibrationResult[] = [];
  private maxHistorySize = 50;

  constructor(params: HRCalibrationParams = {}) {
    this.params = params;
  }

  /**
   * Process a new HR measurement
   */
  process(
    hr_pred: number,
    features: HRCalibrationFeatures
  ): HRCalibrationResult {
    const result = correctHeartRate(hr_pred, this.prevHR, features, this.params);
    
    // Update previous HR for next measurement
    this.prevHR = result.hr_smoothed;
    
    // Store in history
    this.scanHistory.push(result);
    if (this.scanHistory.length > this.maxHistorySize) {
      this.scanHistory.shift();
    }
    
    return result;
  }

  /**
   * Update calibration parameters (for cohort-based tuning)
   */
  updateParams(newParams: HRCalibrationParams): void {
    this.params = { ...this.params, ...newParams };
  }

  /**
   * Reset session state
   */
  reset(initialHR: number = 70): void {
    this.prevHR = initialHR;
    this.scanHistory = [];
  }

  /**
   * Get calibration statistics from history
   */
  getStatistics() {
    if (this.scanHistory.length === 0) {
      return null;
    }

    const hrs = this.scanHistory.map(r => r.hr_smoothed);
    const mean = hrs.reduce((a, b) => a + b, 0) / hrs.length;
    const variance = hrs.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / hrs.length;
    const stdDev = Math.sqrt(variance);

    const lowConfidenceCount = this.scanHistory.filter(r => r.confidence === 'LOW').length;
    const okConfidenceCount = this.scanHistory.filter(r => r.confidence === 'OK').length;
    const highConfidenceCount = this.scanHistory.filter(r => r.confidence === 'HIGH').length;

    return {
      count: this.scanHistory.length,
      mean: Math.round(mean * 10) / 10,
      stdDev: Math.round(stdDev * 10) / 10,
      min: Math.min(...hrs),
      max: Math.max(...hrs),
      confidence_distribution: {
        low: lowConfidenceCount,
        ok: okConfidenceCount,
        high: highConfidenceCount,
      },
    };
  }
}
