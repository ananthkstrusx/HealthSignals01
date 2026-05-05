/**
 * Ambient Lux Service
 * Handles ambient light detection and calibration for camera-based vital detection
 * Updated for v2 schema - uses vitalfusion_v2_calibration table
 */

import { supabase } from '@/integrations/supabase/client';

export interface LuxMeasurement {
  lux: number;
  timestamp: number;
  confidence: number;
}

export interface CalibrationResult {
  factor: number;
  quality: 'good' | 'moderate' | 'poor';
  sampleCount: number;
}

class AmbientLuxService {
  private measurements: LuxMeasurement[] = [];
  private calibrationFactor: number = 1.0;
  private deviceType: string = 'unknown';
  private deviceModel: string = 'unknown';
  private isCalibrated: boolean = false;

  constructor() {
    this.detectDevice();
  }

  private detectDevice(): void {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) {
      this.deviceType = 'ios';
      const match = ua.match(/iPhone|iPad|iPod/);
      this.deviceModel = match ? match[0] : 'unknown';
    } else if (/Android/.test(ua)) {
      this.deviceType = 'android';
      const match = ua.match(/Android\s[\d.]+;[^;]*;\s([^)]+)/);
      this.deviceModel = match ? match[1].trim() : 'android_device';
    } else {
      this.deviceType = 'desktop';
      this.deviceModel = 'browser';
    }
  }

  getDeviceInfo(): { type: string; model: string } {
    return { type: this.deviceType, model: this.deviceModel };
  }

  /**
   * Initialize service and load calibration
   */
  async initialize(): Promise<void> {
    await this.loadCalibrationFactor();
  }

  /**
   * Load calibration factor from acuvital calibration table
   */
  private async loadCalibrationFactor(): Promise<void> {
    try {
      const user = await supabase.auth.getUser();
      if (!user.data.user) return;

      const { data, error } = await supabase
        .from('acuvital_calibrations')
        .select('reference_value, expires_at, decay_factor')
        .eq('user_id', user.data.user.id)
        .eq('source', 'device')
        .eq('metric_type', 'ambient_lux')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Error loading calibration factor:', error);
        return;
      }

      if (data?.reference_value) {
        this.calibrationFactor = data.reference_value;
        this.isCalibrated = true;
        console.log(`Loaded calibration factor: ${this.calibrationFactor}`);
      } else {
        console.log(`No calibration data found, using default factor: ${this.calibrationFactor}`);
      }
    } catch (error) {
      console.error('Failed to load calibration factor:', error);
    }
  }

  /**
   * Save calibration factor to acuvital calibration table
   */
  private async saveCalibrationFactor(factor: number, sampleCount: number = 1): Promise<void> {
    try {
      const user = await supabase.auth.getUser();
      if (!user.data.user) {
        console.error('User not authenticated');
        return;
      }

      const calibrationData = {
        user_id: user.data.user.id,
        source: 'device' as const,
        metric_type: 'ambient_lux',
        calibration_type: 'device_ambient',
        reference_value: factor,
        decay_factor: 1.0,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 day decay
      };

      const { error } = await supabase
        .from('acuvital_calibrations')
        .insert(calibrationData);

      if (error) {
        console.error('Error saving calibration factor:', error);
      } else {
        console.log(`Saved calibration factor: ${factor}`);
        this.calibrationFactor = factor;
        this.isCalibrated = true;
      }
    } catch (error) {
      console.error('Failed to save calibration factor:', error);
    }
  }

  /**
   * Measure ambient light from camera frame
   */
  measureFromFrame(imageData: ImageData): LuxMeasurement {
    const { data, width, height } = imageData;
    let totalBrightness = 0;
    let sampleCount = 0;

    // Sample every 10th pixel for performance
    for (let i = 0; i < data.length; i += 40) { // 4 channels * 10 = 40
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Luminance formula
      const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
      totalBrightness += brightness;
      sampleCount++;
    }

    const avgBrightness = totalBrightness / sampleCount;
    // Convert to approximate lux (this is a rough approximation)
    const estimatedLux = (avgBrightness / 255) * 1000 * this.calibrationFactor;
    
    const measurement: LuxMeasurement = {
      lux: Math.round(estimatedLux),
      timestamp: Date.now(),
      confidence: this.isCalibrated ? 0.8 : 0.5,
    };

    this.measurements.push(measurement);
    // Keep only last 100 measurements
    if (this.measurements.length > 100) {
      this.measurements.shift();
    }

    return measurement;
  }

  /**
   * Get current lux estimate (average of recent measurements)
   */
  getCurrentLux(): number | null {
    if (this.measurements.length === 0) return null;
    
    const recentMeasurements = this.measurements.slice(-10);
    const avgLux = recentMeasurements.reduce((sum, m) => sum + m.lux, 0) / recentMeasurements.length;
    return Math.round(avgLux);
  }

  /**
   * Get light quality classification
   */
  getLightQuality(): 'good' | 'moderate' | 'poor' {
    const lux = this.getCurrentLux();
    if (lux === null) return 'poor';
    
    if (lux >= 300 && lux <= 2000) return 'good';
    if (lux >= 100 && lux <= 5000) return 'moderate';
    return 'poor';
  }

  /**
   * Calibrate with known reference value
   */
  async calibrate(referenceLux: number): Promise<CalibrationResult> {
    const currentEstimate = this.getCurrentLux();
    if (currentEstimate === null || currentEstimate === 0) {
      return { factor: this.calibrationFactor, quality: 'poor', sampleCount: 0 };
    }

    const newFactor = referenceLux / currentEstimate;
    const quality = Math.abs(newFactor - 1.0) < 0.5 ? 'good' : 
                    Math.abs(newFactor - 1.0) < 1.0 ? 'moderate' : 'poor';

    await this.saveCalibrationFactor(newFactor, this.measurements.length);

    return {
      factor: newFactor,
      quality,
      sampleCount: this.measurements.length,
    };
  }

  /**
   * Reset measurements
   */
  reset(): void {
    this.measurements = [];
  }

  /**
   * Check if calibrated
   */
  isServiceCalibrated(): boolean {
    return this.isCalibrated;
  }
}

// Export singleton instance
export const ambientLuxService = new AmbientLuxService();

// Export class for testing
export { AmbientLuxService };
