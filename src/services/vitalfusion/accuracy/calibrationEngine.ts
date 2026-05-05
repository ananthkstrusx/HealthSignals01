/**
 * Layer 5: Advanced Calibration Layer
 * Tickets 5.1-5.4: Multiplicative Scaling, Additive Correction, Context Corrections, Smoothing & Rejection
 */

import type { VPQResult, LQIResult, SNRResult } from '../sqi/qualityMetrics';

/**
 * Calibration Parameters per Biomarker
 */
export interface CalibrationParams {
  biomarker: string;
  alpha: number; // Multiplicative scaling factor
  beta: number; // Additive correction offset
  gamma: {
    vpq: number; // VPQ correction weight
    lqi: number; // LQI correction weight
    fps: number; // FPS correction weight
  };
  emaLambda: number; // EMA smoothing factor (0-1)
  spikeThreshold: number; // Spike rejection threshold (std devs)
  confidenceGateMin: number; // Minimum confidence to apply
}

/**
 * Calibration Result
 */
export interface CalibrationResult {
  rawValue: number;
  scaledValue: number; // After α
  correctedValue: number; // After β
  contextAdjustedValue: number; // After γ
  smoothedValue: number; // After EMA
  finalValue: number; // After spike rejection
  confidence: number;
  applied: {
    multiplicative: boolean;
    additive: boolean;
    contextCorrection: boolean;
    smoothing: boolean;
    spikeRejected: boolean;
  };
}

/**
 * Context for Calibration
 */
export interface CalibrationContext {
  vpq: VPQResult;
  lqi: LQIResult;
  snr: SNRResult;
  fps: number;
  deviceModel: string;
}

/**
 * Advanced Calibration Engine
 */
export class CalibrationEngine {
  private params: Map<string, CalibrationParams>;
  private emaState: Map<string, number>; // EMA history per biomarker
  private history: Map<string, number[]>; // Recent values for spike detection
  
  constructor() {
    this.params = new Map();
    this.emaState = new Map();
    this.history = new Map();
    this.initializeDefaultParams();
  }
  
  /**
   * Ticket 5.1-5.4: Apply full calibration pipeline
   */
  calibrate(
    biomarker: string,
    rawValue: number,
    context: CalibrationContext
  ): CalibrationResult {
    const params = this.params.get(biomarker) || this.getDefaultParams(biomarker);
    
    const result: CalibrationResult = {
      rawValue,
      scaledValue: rawValue,
      correctedValue: rawValue,
      contextAdjustedValue: rawValue,
      smoothedValue: rawValue,
      finalValue: rawValue,
      confidence: this.calculateConfidence(context),
      applied: {
        multiplicative: false,
        additive: false,
        contextCorrection: false,
        smoothing: false,
        spikeRejected: false
      }
    };
    
    // Only apply calibration if confidence is sufficient
    if (result.confidence < params.confidenceGateMin) {
      return result;
    }
    
    // Ticket 5.1: Multiplicative Scaling (α)
    result.scaledValue = this.applyMultiplicativeScaling(rawValue, params.alpha);
    result.applied.multiplicative = true;
    
    // Ticket 5.2: Additive Correction (β)
    result.correctedValue = this.applyAdditiveCorrection(result.scaledValue, params.beta);
    result.applied.additive = true;
    
    // Ticket 5.3: Context Corrections (γ)
    result.contextAdjustedValue = this.applyContextCorrections(
      result.correctedValue,
      params.gamma,
      context
    );
    result.applied.contextCorrection = true;
    
    // Ticket 5.4: EMA Smoothing
    result.smoothedValue = this.applyEMASmoothing(
      biomarker,
      result.contextAdjustedValue,
      params.emaLambda
    );
    result.applied.smoothing = true;
    
    // Ticket 5.4: Spike Rejection
    const spikeResult = this.applySpikeRejection(
      biomarker,
      result.smoothedValue,
      params.spikeThreshold
    );
    result.finalValue = spikeResult.value;
    result.applied.spikeRejected = spikeResult.rejected;
    
    return result;
  }
  
  /**
   * Ticket 5.1: Multiplicative Scaling
   * y' = α * y_raw
   */
  private applyMultiplicativeScaling(value: number, alpha: number): number {
    return alpha * value;
  }
  
  /**
   * Ticket 5.2: Additive Correction
   * y'' = y' + β
   */
  private applyAdditiveCorrection(value: number, beta: number): number {
    return value + beta;
  }
  
  /**
   * Ticket 5.3: Context Corrections
   * y''' = y'' + γ1(1-VPQ) + γ2(1-LQI) + γ3(30-fps)/30
   */
  private applyContextCorrections(
    value: number,
    gamma: CalibrationParams['gamma'],
    context: CalibrationContext
  ): number {
    // VPQ correction: Lower VPQ = higher correction
    const vpqCorrection = gamma.vpq * (1 - context.vpq.vpq);
    
    // LQI correction: Lower LQI = higher correction
    const lqiCorrection = gamma.lqi * (1 - context.lqi.lqi);
    
    // FPS correction: Lower FPS = higher correction
    const fpsCorrection = gamma.fps * (30 - context.fps) / 30;
    
    return value + vpqCorrection + lqiCorrection + fpsCorrection;
  }
  
  /**
   * Ticket 5.4: EMA Smoothing
   * y_smooth[t] = λ * y'''[t] + (1-λ) * y_smooth[t-1]
   */
  private applyEMASmoothing(
    biomarker: string,
    value: number,
    lambda: number
  ): number {
    const previousEMA = this.emaState.get(biomarker);
    
    if (previousEMA === undefined) {
      // First value: no smoothing
      this.emaState.set(biomarker, value);
      return value;
    }
    
    // Apply EMA
    const smoothed = lambda * value + (1 - lambda) * previousEMA;
    this.emaState.set(biomarker, smoothed);
    
    return smoothed;
  }
  
  /**
   * Ticket 5.4: Spike Rejection
   * Reject values that are >N standard deviations from recent mean
   */
  private applySpikeRejection(
    biomarker: string,
    value: number,
    thresholdStdDevs: number
  ): { value: number; rejected: boolean } {
    // Get recent history
    const history = this.history.get(biomarker) || [];
    
    if (history.length < 3) {
      // Not enough history: accept value
      history.push(value);
      this.history.set(biomarker, history.slice(-10)); // Keep last 10 values
      return { value, rejected: false };
    }
    
    // Calculate mean and std dev of recent history
    const mean = history.reduce((sum, v) => sum + v, 0) / history.length;
    const variance = history.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / history.length;
    const stdDev = Math.sqrt(variance);
    
    // Check if current value is a spike
    const zScore = Math.abs(value - mean) / (stdDev + 0.001);
    const isSpike = zScore > thresholdStdDevs;
    
    if (isSpike) {
      // Reject spike: use previous EMA value
      const previousEMA = this.emaState.get(biomarker) || mean;
      return { value: previousEMA, rejected: true };
    }
    
    // Accept value and update history
    history.push(value);
    this.history.set(biomarker, history.slice(-10));
    return { value, rejected: false };
  }
  
  /**
   * Calculate overall confidence from context
   */
  private calculateConfidence(context: CalibrationContext): number {
    // Weighted confidence from VPQ, LQI, SNR
    const vpqConf = context.vpq.vpq;
    const lqiConf = context.lqi.lqi;
    const snrConf = Math.min(1.0, context.snr.snr / 10);
    
    return 0.4 * vpqConf + 0.35 * lqiConf + 0.25 * snrConf;
  }
  
  /**
   * Set calibration parameters for a biomarker
   */
  setParams(biomarker: string, params: CalibrationParams): void {
    this.params.set(biomarker, params);
  }
  
  /**
   * Reset EMA state (e.g., for new session)
   */
  reset(): void {
    this.emaState.clear();
    this.history.clear();
  }
  
  /**
   * Initialize default parameters for all biomarkers
   */
  private initializeDefaultParams(): void {
    const biomarkers = [
      'heartRate', 'hrv', 'spO2', 'respiratoryRate',
      'systolicBP', 'diastolicBP',
      'hemoglobin', 'hba1c', 'glucose', 'totalCholesterol',
      'bilirubin', 'creatinine', 'crp'
    ];
    
    for (const biomarker of biomarkers) {
      this.params.set(biomarker, this.getDefaultParams(biomarker));
    }
  }
  
  /**
   * Get default calibration parameters
   */
  private getDefaultParams(biomarker: string): CalibrationParams {
    // Default parameters (should be learned from training data)
    return {
      biomarker,
      alpha: 1.0, // No scaling by default
      beta: 0.0, // No offset by default
      gamma: {
        vpq: 0.05, // Small VPQ correction
        lqi: 0.03, // Small LQI correction
        fps: 0.02 // Small FPS correction
      },
      emaLambda: 0.3, // 30% new value, 70% history
      spikeThreshold: 3.0, // 3 standard deviations
      confidenceGateMin: 0.3 // Minimum 30% confidence
    };
  }
  
  /**
   * Get all current parameters
   */
  getAllParams(): Map<string, CalibrationParams> {
    return new Map(this.params);
  }
}

/**
 * Create calibration engine instance
 */
export const createCalibrationEngine = (): CalibrationEngine => {
  return new CalibrationEngine();
};
