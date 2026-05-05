/**
 * Layer 7: Device-Specific Adaptation
 * Ticket 7.1: Device Profile Lookup Table
 */

/**
 * Device Profile
 */
export interface DeviceProfile {
  manufacturer: string;
  model: string;
  sensorSensitivity: {
    red: number; // Relative sensitivity 0-1
    green: number;
    blue: number;
  };
  colorCalibration: {
    redGain: number;
    greenGain: number;
    blueGain: number;
    whiteBalance: number; // Color temperature in Kelvin
  };
  noiseFloor: number; // Baseline noise level
  fpsCapability: number[]; // Supported FPS values
  resolutionOptions: string[];
  opticalCharacteristics: {
    lensFStop: number;
    pixelSize: number; // μm
    quantumEfficiency: number; // 0-1
  };
}

/**
 * Device-Specific Corrections
 */
export interface DeviceCorrections {
  sensitivityCorrection: { r: number; g: number; b: number };
  colorCorrection: { r: number; g: number; b: number };
  noiseCorrection: number;
  totalCorrection: number;
}

/**
 * Device Adaptation Engine
 */
export class DeviceAdaptationEngine {
  private deviceProfiles: Map<string, DeviceProfile>;
  
  constructor() {
    this.deviceProfiles = new Map();
    this.initializeDeviceProfiles();
  }
  
  /**
   * Apply device-specific corrections to biomarker prediction
   */
  applyDeviceCorrections(
    biomarker: string,
    rawValue: number,
    deviceModel: string,
    rgbSignals: { r: number; g: number; b: number }
  ): { correctedValue: number; corrections: DeviceCorrections } {
    const profile = this.getDeviceProfile(deviceModel);
    
    // Calculate corrections
    const sensitivityCorrection = this.calculateSensitivityCorrection(
      rgbSignals,
      profile.sensorSensitivity
    );
    
    const colorCorrection = this.calculateColorCorrection(
      rgbSignals,
      profile.colorCalibration
    );
    
    const noiseCorrection = this.calculateNoiseCorrection(
      rawValue,
      profile.noiseFloor,
      biomarker
    );
    
    // Total correction combines all factors
    const totalCorrection = 
      (sensitivityCorrection.r + sensitivityCorrection.g + sensitivityCorrection.b) / 3 +
      (colorCorrection.r + colorCorrection.g + colorCorrection.b) / 3 +
      noiseCorrection;
    
    const correctedValue = rawValue + totalCorrection;
    
    return {
      correctedValue,
      corrections: {
        sensitivityCorrection,
        colorCorrection,
        noiseCorrection,
        totalCorrection
      }
    };
  }
  
  /**
   * Sensor sensitivity correction
   * Accounts for different sensor QE and spectral response
   */
  private calculateSensitivityCorrection(
    rgbSignals: { r: number; g: number; b: number },
    sensorSensitivity: DeviceProfile['sensorSensitivity']
  ): { r: number; g: number; b: number } {
    // Reference sensitivity: 1.0 (ideal sensor)
    // Lower sensitivity = need to boost signal
    
    const rCorrection = rgbSignals.r * (1.0 - sensorSensitivity.red) * 0.1;
    const gCorrection = rgbSignals.g * (1.0 - sensorSensitivity.green) * 0.1;
    const bCorrection = rgbSignals.b * (1.0 - sensorSensitivity.blue) * 0.1;
    
    return { r: rCorrection, g: gCorrection, b: bCorrection };
  }
  
  /**
   * Color calibration correction
   * Accounts for camera white balance and color matrix
   */
  private calculateColorCorrection(
    rgbSignals: { r: number; g: number; b: number },
    colorCalibration: DeviceProfile['colorCalibration']
  ): { r: number; g: number; b: number } {
    // Reference white balance: 5000K (D50 illuminant)
    const referenceWB = 5000;
    const wbDelta = (colorCalibration.whiteBalance - referenceWB) / 1000;
    
    // Apply color gains and white balance correction
    const rCorrection = (colorCalibration.redGain - 1.0) * rgbSignals.r * 0.1 + wbDelta * 0.5;
    const gCorrection = (colorCalibration.greenGain - 1.0) * rgbSignals.g * 0.1;
    const bCorrection = (colorCalibration.blueGain - 1.0) * rgbSignals.b * 0.1 - wbDelta * 0.5;
    
    return { r: rCorrection, g: gCorrection, b: bCorrection };
  }
  
  /**
   * Noise floor correction
   * Higher noise floor = lower confidence = larger correction
   */
  private calculateNoiseCorrection(
    value: number,
    noiseFloor: number,
    biomarker: string
  ): number {
    // Reference noise floor: 0.01 (low noise device)
    const referenceNoise = 0.01;
    const noiseDelta = noiseFloor - referenceNoise;
    
    // Biomarker-specific noise sensitivity
    const noiseSensitivity: Record<string, number> = {
      heartRate: 0.5,
      hrv: 0.8,
      spO2: 0.7,
      respiratoryRate: 0.6,
      hemoglobin: 1.0,
      hba1c: 1.2,
      glucose: 1.0,
      totalCholesterol: 0.9,
      bilirubin: 1.1,
      creatinine: 0.8,
      crp: 0.9
    };
    
    const sensitivity = noiseSensitivity[biomarker] || 0.8;
    
    // Correction increases with noise floor
    return -noiseDelta * sensitivity * value * 0.1;
  }
  
  /**
   * Get device profile, with fallback to generic profile
   */
  getDeviceProfile(deviceModel: string): DeviceProfile {
    // Try exact match first
    let profile = this.deviceProfiles.get(deviceModel);
    if (profile) return profile;
    
    // Try manufacturer match
    const manufacturer = this.extractManufacturer(deviceModel);
    for (const [key, prof] of this.deviceProfiles.entries()) {
      if (key.includes(manufacturer)) {
        return prof;
      }
    }
    
    // Fallback to generic profile
    return this.getGenericProfile();
  }
  
  /**
   * Initialize device profiles database
   */
  private initializeDeviceProfiles(): void {
    // iPhone profiles
    this.deviceProfiles.set('iPhone 12', {
      manufacturer: 'Apple',
      model: 'iPhone 12',
      sensorSensitivity: { red: 0.85, green: 0.90, blue: 0.82 },
      colorCalibration: { redGain: 1.05, greenGain: 1.0, blueGain: 1.08, whiteBalance: 5200 },
      noiseFloor: 0.015,
      fpsCapability: [24, 30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.6, pixelSize: 1.4, quantumEfficiency: 0.85 }
    });
    
    this.deviceProfiles.set('iPhone 13', {
      manufacturer: 'Apple',
      model: 'iPhone 13',
      sensorSensitivity: { red: 0.87, green: 0.92, blue: 0.84 },
      colorCalibration: { redGain: 1.04, greenGain: 1.0, blueGain: 1.07, whiteBalance: 5100 },
      noiseFloor: 0.012,
      fpsCapability: [24, 30, 60, 240],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.6, pixelSize: 1.7, quantumEfficiency: 0.87 }
    });
    
    this.deviceProfiles.set('iPhone 14', {
      manufacturer: 'Apple',
      model: 'iPhone 14',
      sensorSensitivity: { red: 0.89, green: 0.94, blue: 0.86 },
      colorCalibration: { redGain: 1.03, greenGain: 1.0, blueGain: 1.06, whiteBalance: 5000 },
      noiseFloor: 0.010,
      fpsCapability: [24, 30, 60, 240],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.5, pixelSize: 1.9, quantumEfficiency: 0.89 }
    });
    
    // Samsung Galaxy profiles
    this.deviceProfiles.set('Galaxy S21', {
      manufacturer: 'Samsung',
      model: 'Galaxy S21',
      sensorSensitivity: { red: 0.82, green: 0.88, blue: 0.80 },
      colorCalibration: { redGain: 1.08, greenGain: 1.0, blueGain: 1.10, whiteBalance: 5400 },
      noiseFloor: 0.018,
      fpsCapability: [24, 30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.8, pixelSize: 1.4, quantumEfficiency: 0.82 }
    });
    
    this.deviceProfiles.set('Galaxy S22', {
      manufacturer: 'Samsung',
      model: 'Galaxy S22',
      sensorSensitivity: { red: 0.84, green: 0.90, blue: 0.82 },
      colorCalibration: { redGain: 1.07, greenGain: 1.0, blueGain: 1.09, whiteBalance: 5300 },
      noiseFloor: 0.016,
      fpsCapability: [24, 30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.8, pixelSize: 1.8, quantumEfficiency: 0.84 }
    });
    
    this.deviceProfiles.set('Galaxy S23', {
      manufacturer: 'Samsung',
      model: 'Galaxy S23',
      sensorSensitivity: { red: 0.86, green: 0.91, blue: 0.84 },
      colorCalibration: { redGain: 1.06, greenGain: 1.0, blueGain: 1.08, whiteBalance: 5200 },
      noiseFloor: 0.014,
      fpsCapability: [24, 30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.7, pixelSize: 2.0, quantumEfficiency: 0.86 }
    });
    
    // Google Pixel profiles
    this.deviceProfiles.set('Pixel 6', {
      manufacturer: 'Google',
      model: 'Pixel 6',
      sensorSensitivity: { red: 0.83, green: 0.89, blue: 0.81 },
      colorCalibration: { redGain: 1.06, greenGain: 1.0, blueGain: 1.09, whiteBalance: 5100 },
      noiseFloor: 0.017,
      fpsCapability: [30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.85, pixelSize: 1.4, quantumEfficiency: 0.83 }
    });
    
    this.deviceProfiles.set('Pixel 7', {
      manufacturer: 'Google',
      model: 'Pixel 7',
      sensorSensitivity: { red: 0.85, green: 0.91, blue: 0.83 },
      colorCalibration: { redGain: 1.05, greenGain: 1.0, blueGain: 1.08, whiteBalance: 5050 },
      noiseFloor: 0.015,
      fpsCapability: [30, 60],
      resolutionOptions: ['1920x1080', '3840x2160'],
      opticalCharacteristics: { lensFStop: 1.85, pixelSize: 1.4, quantumEfficiency: 0.85 }
    });
  }
  
  /**
   * Generic profile for unknown devices
   */
  private getGenericProfile(): DeviceProfile {
    return {
      manufacturer: 'Generic',
      model: 'Unknown',
      sensorSensitivity: { red: 0.80, green: 0.85, blue: 0.78 },
      colorCalibration: { redGain: 1.0, greenGain: 1.0, blueGain: 1.0, whiteBalance: 5000 },
      noiseFloor: 0.020,
      fpsCapability: [30],
      resolutionOptions: ['1920x1080'],
      opticalCharacteristics: { lensFStop: 2.0, pixelSize: 1.5, quantumEfficiency: 0.75 }
    };
  }
  
  /**
   * Extract manufacturer from device model string
   */
  private extractManufacturer(deviceModel: string): string {
    const lower = deviceModel.toLowerCase();
    if (lower.includes('iphone')) return 'Apple';
    if (lower.includes('galaxy') || lower.includes('samsung')) return 'Samsung';
    if (lower.includes('pixel')) return 'Google';
    if (lower.includes('oneplus')) return 'OnePlus';
    if (lower.includes('xiaomi')) return 'Xiaomi';
    return 'Unknown';
  }
  
  /**
   * Add custom device profile
   */
  addDeviceProfile(model: string, profile: DeviceProfile): void {
    this.deviceProfiles.set(model, profile);
  }
  
  /**
   * Get all registered device profiles
   */
  getAllProfiles(): Map<string, DeviceProfile> {
    return new Map(this.deviceProfiles);
  }
}

/**
 * Create device adaptation engine
 */
export const createDeviceAdaptationEngine = (): DeviceAdaptationEngine => {
  return new DeviceAdaptationEngine();
};
