/**
 * Temporal Smoothing & Calibration for VitalFusion Biomarkers
 * Reduces noise and aligns predictions with lab-confirmed values
 */

export interface CalibrationData {
  biomarker: string;
  labValue: number;
  predictedValue: number;
  timestamp: string;
}

export interface SmoothedValue {
  current: number;
  smoothed: number;
  calibrated: number;
  confidence: number;
}

export class TemporalSmoothingService {
  private static readonly SMOOTHING_WINDOW = 5; // Last 5 readings
  private static readonly CALIBRATION_STORAGE_KEY = 'vitalfusion-calibration';
  
  // Biomarker-specific smoothing parameters (lower alpha = more smoothing)
  private static readonly BIOMARKER_ALPHA: Record<string, number> = {
    'hbA1c': 0.15,           // Very aggressive smoothing for HbA1c (15% current, 85% history)
    'bloodGlucose': 0.2,     // Aggressive smoothing for glucose
    'totalCholesterol': 0.2, // Aggressive smoothing for cholesterol
    'hemoglobin': 0.25,      // Moderate smoothing
    'bilirubin': 0.25,       // Moderate smoothing
    'creatinine': 0.25,      // Moderate smoothing
    'urea': 0.25,            // Moderate smoothing
    'systolic': 0.25,        // BP smoothing - 25% current, 75% history
    'diastolic': 0.25,       // BP smoothing - 25% current, 75% history
    'default': 0.3           // Default for other biomarkers
  };
  
  // Blood pressure history for smoothing
  private static bpHistory: { systolic: number[]; diastolic: number[] } = {
    systolic: [],
    diastolic: []
  };
  
  /**
   * Apply smoothing to blood pressure values
   * Uses EMA with 25% current value, 75% history
   */
  static smoothBloodPressure(
    systolic: number,
    diastolic: number
  ): { systolic: SmoothedValue; diastolic: SmoothedValue } {
    const BP_ALPHA = 0.25;
    const BP_HISTORY_LIMIT = 10;
    
    // Add to history
    this.bpHistory.systolic.push(systolic);
    this.bpHistory.diastolic.push(diastolic);
    
    // Trim history to limit
    if (this.bpHistory.systolic.length > BP_HISTORY_LIMIT) {
      this.bpHistory.systolic = this.bpHistory.systolic.slice(-BP_HISTORY_LIMIT);
    }
    if (this.bpHistory.diastolic.length > BP_HISTORY_LIMIT) {
      this.bpHistory.diastolic = this.bpHistory.diastolic.slice(-BP_HISTORY_LIMIT);
    }
    
    // Calculate EMA for systolic
    let systolicEma = this.bpHistory.systolic[0];
    for (let i = 1; i < this.bpHistory.systolic.length; i++) {
      systolicEma = BP_ALPHA * this.bpHistory.systolic[i] + (1 - BP_ALPHA) * systolicEma;
    }
    
    // Calculate EMA for diastolic
    let diastolicEma = this.bpHistory.diastolic[0];
    for (let i = 1; i < this.bpHistory.diastolic.length; i++) {
      diastolicEma = BP_ALPHA * this.bpHistory.diastolic[i] + (1 - BP_ALPHA) * diastolicEma;
    }
    
    // Apply calibration offsets
    const systolicOffset = this.getCalibrationOffset('systolic') + this.getMLCalibrationOffset('systolic');
    const diastolicOffset = this.getCalibrationOffset('diastolic') + this.getMLCalibrationOffset('diastolic');
    
    const confidence = Math.min(0.95, 0.5 + (this.bpHistory.systolic.length / BP_HISTORY_LIMIT) * 0.45);
    
    return {
      systolic: {
        current: systolic,
        smoothed: Math.round(systolicEma),
        calibrated: Math.round(systolicEma + systolicOffset),
        confidence
      },
      diastolic: {
        current: diastolic,
        smoothed: Math.round(diastolicEma),
        calibrated: Math.round(diastolicEma + diastolicOffset),
        confidence
      }
    };
  }
  
  /**
   * Reset BP history (call when starting new session)
   */
  static resetBPHistory(): void {
    this.bpHistory = { systolic: [], diastolic: [] };
  }
  
  /**
   * Apply exponential moving average smoothing to a biomarker
   */
  static smoothBiomarker(
    biomarkerKey: string,
    currentValue: number,
    alpha?: number // Optional override, otherwise uses biomarker-specific alpha
  ): SmoothedValue {
    // Use biomarker-specific alpha or provided alpha or default
    const effectiveAlpha = alpha ?? this.BIOMARKER_ALPHA[biomarkerKey] ?? this.BIOMARKER_ALPHA['default'];
    try {
      const history = JSON.parse(localStorage.getItem('vitalfusion-history') || '[]');
      
      if (history.length === 0) {
        return {
          current: currentValue,
          smoothed: currentValue,
          calibrated: currentValue,
          confidence: 0.5
        };
      }
      
      // Extract recent values for this biomarker
      const recentValues: number[] = [];
      for (let i = Math.max(0, history.length - this.SMOOTHING_WINDOW); i < history.length; i++) {
        const value = this.extractBiomarkerValue(history[i], biomarkerKey);
        if (value !== null) recentValues.push(value);
      }
      
      if (recentValues.length === 0) {
        return {
          current: currentValue,
          smoothed: currentValue,
          calibrated: currentValue,
          confidence: 0.5
        };
      }
      
      // Calculate exponential moving average
      let ema = recentValues[0];
      for (let i = 1; i < recentValues.length; i++) {
        ema = effectiveAlpha * recentValues[i] + (1 - effectiveAlpha) * ema;
      }
      
      // Final smoothed value includes current reading
      const smoothed = effectiveAlpha * currentValue + (1 - effectiveAlpha) * ema;
      
      // Apply user calibration offset if available
      const userCalibrationOffset = this.getCalibrationOffset(biomarkerKey);
      
      // Apply ML-trained calibration offset if available
      const mlCalibrationOffset = this.getMLCalibrationOffset(biomarkerKey);
      
      // Combine both calibrations
      const totalOffset = userCalibrationOffset + mlCalibrationOffset;
      const calibrated = smoothed + totalOffset;
      
      if (totalOffset !== 0) {
        console.log(`🎯 Applied calibration to ${biomarkerKey}: user=${userCalibrationOffset.toFixed(3)}, ML=${mlCalibrationOffset.toFixed(3)}, total=${totalOffset.toFixed(3)}`);
      }
      
      // Confidence increases with more data points
      const confidence = Math.min(0.95, 0.5 + (recentValues.length / this.SMOOTHING_WINDOW) * 0.45);
      
      return {
        current: currentValue,
        smoothed,
        calibrated,
        confidence
      };
    } catch (e) {
      console.error('Temporal smoothing error:', e);
      return {
        current: currentValue,
        smoothed: currentValue,
        calibrated: currentValue,
        confidence: 0.5
      };
    }
  }
  
  /**
   * Extract biomarker value from history entry
   */
  private static extractBiomarkerValue(entry: any, biomarkerKey: string): number | null {
    const fieldMap: Record<string, string> = {
      hbA1c: 'hbA1c',
      bloodGlucose: 'bloodGlucose',
      hemoglobin: 'hemoglobin',
      totalCholesterol: 'totalCholesterol',
      bilirubin: 'bilirubin',
      sodium: 'sodium',
      potassium: 'potassium',
      creatinine: 'creatinine',
      urea: 'urea',
      crp: 'crp'
    };
    
    const fieldName = fieldMap[biomarkerKey] || biomarkerKey;
    const value = entry?.biomarkers?.[fieldName];
    return typeof value === 'number' ? value : null;
  }
  
  /**
   * Store calibration data based on lab-confirmed value
   */
  static calibrate(biomarkerKey: string, labValue: number, predictedValue: number): void {
    try {
      const calibrations = this.getCalibrations();
      
      // Calculate offset
      const offset = labValue - predictedValue;
      
      // Store calibration
      calibrations[biomarkerKey] = {
        biomarker: biomarkerKey,
        labValue,
        predictedValue,
        offset,
        timestamp: new Date().toISOString()
      };
      
      localStorage.setItem(this.CALIBRATION_STORAGE_KEY, JSON.stringify(calibrations));
      
      console.log(`✅ Calibration stored for ${biomarkerKey}: Lab=${labValue}, Predicted=${predictedValue}, Offset=${offset.toFixed(2)}`);
    } catch (e) {
      console.error('Calibration storage error:', e);
    }
  }
  
  /**
   * Get calibration offset for a biomarker
   */
  static getCalibrationOffset(biomarkerKey: string): number {
    try {
      const calibrations = this.getCalibrations();
      return calibrations[biomarkerKey]?.offset || 0;
    } catch (e) {
      return 0;
    }
  }
  
  /**
   * Get ML-trained calibration offset for a biomarker
   */
  static getMLCalibrationOffset(biomarkerKey: string): number {
    try {
      const mlCalibrations = localStorage.getItem('vitalfusion-ml-calibrations');
      if (!mlCalibrations) return 0;
      
      const calibrations = JSON.parse(mlCalibrations);
      return calibrations[biomarkerKey]?.offset || 0;
    } catch (e) {
      return 0;
    }
  }
  
  /**
   * Get all calibrations
   */
  private static getCalibrations(): Record<string, any> {
    try {
      const stored = localStorage.getItem(this.CALIBRATION_STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      return {};
    }
  }
  
  /**
   * Get all stored calibrations for display
   */
  static getAllCalibrations(): CalibrationData[] {
    try {
      const calibrations = this.getCalibrations();
      return Object.values(calibrations);
    } catch (e) {
      return [];
    }
  }
  
  /**
   * Clear calibration for a specific biomarker
   */
  static clearCalibration(biomarkerKey: string): void {
    try {
      const calibrations = this.getCalibrations();
      delete calibrations[biomarkerKey];
      localStorage.setItem(this.CALIBRATION_STORAGE_KEY, JSON.stringify(calibrations));
      console.log(`🧹 Calibration cleared for ${biomarkerKey}`);
    } catch (e) {
      console.error('Clear calibration error:', e);
    }
  }
  
  /**
   * Apply smoothing to all biomarkers in a dataset
   */
  static smoothAllBiomarkers(biomarkers: any): any {
    const smoothedBiomarkers: any = {};
    
    const biomarkerKeys = [
      'hbA1c', 'bloodGlucose', 'hemoglobin', 'totalCholesterol',
      'bilirubin', 'sodium', 'potassium', 'creatinine', 'urea', 'crp'
    ];
    
    for (const key of biomarkerKeys) {
      if (biomarkers[key] !== undefined) {
        const smoothed = this.smoothBiomarker(key, biomarkers[key]);
        smoothedBiomarkers[key] = smoothed.calibrated;
      }
    }
    
    // Preserve other fields
    return { ...biomarkers, ...smoothedBiomarkers };
  }
}
