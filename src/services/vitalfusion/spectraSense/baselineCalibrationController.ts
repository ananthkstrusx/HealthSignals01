/**
 * 🔒 SpectraSense_Baseline_Calibration_Controller
 * 
 * Enforces baseline calibration for physiological parameters.
 * 
 * BASELINE CALIBRATION RULES:
 * - Calibration is multi-scan, not single-scan
 * - Calibration requires resting state and high signal quality
 * - Median of consistent scans defines baseline
 * - Baseline is INVALID until ≤5% variation is achieved
 * 
 * No numeric values may be finalized until baseline_status == VALID.
 */

import { secureLog } from '@/utils/secureLogger';

// ═══════════════════════════════════════════════════════════════════════════
// CALIBRATION CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════

export const CALIBRATION_CONFIG = {
  /** Minimum scans required for baseline */
  MIN_SCANS_FOR_BASELINE: 3,
  
  /** Maximum variation allowed for valid baseline (5%) */
  MAX_VARIATION_PERCENT: 5,
  
  /** Minimum signal quality for calibration scan */
  MIN_SIGNAL_QUALITY: 0.7,
  
  /** Minimum resting state confidence */
  MIN_RESTING_STATE_CONFIDENCE: 0.6,
  
  /** Time window for calibration scans (ms) - 30 minutes */
  CALIBRATION_WINDOW_MS: 30 * 60 * 1000,
};

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type BaselineStatus = 'PENDING' | 'COLLECTING' | 'VALID' | 'INVALID' | 'STALE';

export interface CalibrationScan {
  value: number;
  timestamp: number;
  signalQuality: number;
  restingStateConfidence: number;
  isValid: boolean;
}

export interface BaselineCalibrationState {
  parameter: string;
  status: BaselineStatus;
  scans: CalibrationScan[];
  baselineValue: number | null;
  variationPercent: number | null;
  lastUpdated: string;
  message: string;
}

export interface CalibrationResult {
  canFinalize: boolean;
  baselineValue: number | null;
  variationPercent: number;
  status: BaselineStatus;
  scansCollected: number;
  scansRequired: number;
  message: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// BASELINE CALIBRATION CONTROLLER
// ═══════════════════════════════════════════════════════════════════════════

export class BaselineCalibrationController {
  private calibrationStates: Map<string, BaselineCalibrationState> = new Map();
  
  /**
   * Add a calibration scan for a parameter
   */
  addCalibrationScan(
    parameter: string,
    value: number,
    signalQuality: number,
    restingStateConfidence: number
  ): CalibrationResult {
    // Validate scan quality
    const isValidScan = 
      signalQuality >= CALIBRATION_CONFIG.MIN_SIGNAL_QUALITY &&
      restingStateConfidence >= CALIBRATION_CONFIG.MIN_RESTING_STATE_CONFIDENCE;
    
    const scan: CalibrationScan = {
      value,
      timestamp: Date.now(),
      signalQuality,
      restingStateConfidence,
      isValid: isValidScan,
    };
    
    // Get or create state
    let state = this.calibrationStates.get(parameter);
    if (!state) {
      state = {
        parameter,
        status: 'COLLECTING',
        scans: [],
        baselineValue: null,
        variationPercent: null,
        lastUpdated: new Date().toISOString(),
        message: 'Collecting baseline scans...',
      };
    }
    
    // Only add valid scans
    if (isValidScan) {
      // Filter out old scans outside window
      const windowStart = Date.now() - CALIBRATION_CONFIG.CALIBRATION_WINDOW_MS;
      state.scans = state.scans.filter(s => s.timestamp >= windowStart);
      state.scans.push(scan);
    }
    
    // Evaluate baseline
    const result = this.evaluateBaseline(state);
    state.status = result.status;
    state.baselineValue = result.baselineValue;
    state.variationPercent = result.variationPercent;
    state.message = result.message;
    state.lastUpdated = new Date().toISOString();
    
    this.calibrationStates.set(parameter, state);
    
    secureLog.log('📊 Calibration scan added', {
      parameter,
      isValidScan,
      scansCollected: state.scans.length,
      status: result.status,
    });
    
    return result;
  }
  
  /**
   * Evaluate if baseline can be finalized
   */
  private evaluateBaseline(state: BaselineCalibrationState): CalibrationResult {
    const validScans = state.scans.filter(s => s.isValid);
    const scansCollected = validScans.length;
    const scansRequired = CALIBRATION_CONFIG.MIN_SCANS_FOR_BASELINE;
    
    // Not enough scans
    if (scansCollected < scansRequired) {
      return {
        canFinalize: false,
        baselineValue: null,
        variationPercent: 0,
        status: 'COLLECTING',
        scansCollected,
        scansRequired,
        message: `Collecting baseline: ${scansCollected}/${scansRequired} scans`,
      };
    }
    
    // Calculate median and variation
    const values = validScans.map(s => s.value).sort((a, b) => a - b);
    const median = this.calculateMedian(values);
    const variation = this.calculateVariationPercent(values, median);
    
    // Check if variation is acceptable
    if (variation <= CALIBRATION_CONFIG.MAX_VARIATION_PERCENT) {
      return {
        canFinalize: true,
        baselineValue: median,
        variationPercent: variation,
        status: 'VALID',
        scansCollected,
        scansRequired,
        message: 'Baseline established successfully',
      };
    }
    
    // Variation too high
    return {
      canFinalize: false,
      baselineValue: null,
      variationPercent: variation,
      status: 'INVALID',
      scansCollected,
      scansRequired,
      message: `Variation too high (${variation.toFixed(1)}% > ${CALIBRATION_CONFIG.MAX_VARIATION_PERCENT}%). Please ensure resting state.`,
    };
  }
  
  /**
   * Calculate median of values
   */
  private calculateMedian(sortedValues: number[]): number {
    const mid = Math.floor(sortedValues.length / 2);
    if (sortedValues.length % 2 === 0) {
      return (sortedValues[mid - 1] + sortedValues[mid]) / 2;
    }
    return sortedValues[mid];
  }
  
  /**
   * Calculate coefficient of variation as percentage
   */
  private calculateVariationPercent(values: number[], median: number): number {
    if (median === 0) return 0;
    const deviations = values.map(v => Math.abs(v - median));
    const meanDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
    return (meanDeviation / median) * 100;
  }
  
  /**
   * Get current calibration state for a parameter
   */
  getCalibrationState(parameter: string): BaselineCalibrationState | null {
    return this.calibrationStates.get(parameter) || null;
  }
  
  /**
   * Check if baseline is valid for a parameter
   */
  isBaselineValid(parameter: string): boolean {
    const state = this.calibrationStates.get(parameter);
    return state?.status === 'VALID';
  }
  
  /**
   * Get baseline value (only if VALID)
   */
  getValidBaseline(parameter: string): number | null {
    const state = this.calibrationStates.get(parameter);
    if (state?.status === 'VALID') {
      return state.baselineValue;
    }
    return null;
  }
  
  /**
   * Invalidate baseline for a parameter
   */
  invalidateBaseline(parameter: string, reason: string): void {
    const state = this.calibrationStates.get(parameter);
    if (state) {
      state.status = 'INVALID';
      state.message = `Baseline invalidated: ${reason}`;
      state.lastUpdated = new Date().toISOString();
      
      secureLog.log('⚠️ Baseline invalidated', { parameter, reason });
    }
  }
  
  /**
   * Reset calibration for a parameter
   */
  resetCalibration(parameter: string): void {
    this.calibrationStates.delete(parameter);
    secureLog.log('🔄 Calibration reset', { parameter });
  }
  
  /**
   * ENFORCEMENT: Check if numeric values can be finalized
   * Returns false if baseline_status != VALID
   */
  canFinalizeNumericValue(parameter: string): boolean {
    const state = this.calibrationStates.get(parameter);
    return state?.status === 'VALID';
  }
}

// Export singleton instance
export const baselineCalibrationController = new BaselineCalibrationController();
