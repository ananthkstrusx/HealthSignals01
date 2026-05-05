/**
 * Device Adapter Framework
 * Pluggable adapters for various medical devices
 */

import { secureLog } from '@/utils/secureLogger';

// FHIR-like observation structure
export interface FHIRObservation {
  resourceType: 'Observation';
  id?: string;
  status: 'final' | 'preliminary' | 'amended' | 'corrected';
  code: {
    coding: Array<{
      system: string;
      code: string;
      display: string;
    }>;
  };
  subject: {
    reference: string;
  };
  effectiveDateTime: string;
  valueQuantity?: {
    value: number;
    unit: string;
    system: string;
    code: string;
  };
  device?: {
    reference: string;
    display: string;
  };
  component?: Array<{
    code: {
      coding: Array<{
        system: string;
        code: string;
        display: string;
      }>;
    };
    valueQuantity: {
      value: number;
      unit: string;
    };
  }>;
}

export interface QualityResult {
  isValid: boolean;
  qualityScore: number;
  issues: string[];
  recommendations: string[];
}

export interface ParsedObservation {
  parameterCode: string;
  parameterName: string;
  value: number;
  unit: string;
  timestamp: Date;
  deviceId: string;
  deviceModel: string;
  confidence: number;
  rawData?: any;
}

// Abstract base adapter interface
export interface DeviceAdapter {
  deviceType: string;
  supportedParameters: string[];
  
  // Check if device is connected/available
  isAvailable(): Promise<boolean>;
  
  // Start listening for data
  listen(callback: (data: any) => void): Promise<void>;
  
  // Stop listening
  stopListening(): Promise<void>;
  
  // Parse raw device data
  parse(rawData: any): ParsedObservation[];
  
  // Convert to FHIR format
  toFHIR(observation: ParsedObservation, patientId: string): FHIRObservation;
  
  // Quality check on observation
  qualityCheck(observation: ParsedObservation): QualityResult;
  
  // Get device info
  getDeviceInfo(): Promise<{ model: string; firmware: string; serialNumber: string; batteryLevel?: number }>;
}

// Base implementation with common functionality
export abstract class BaseDeviceAdapter implements DeviceAdapter {
  abstract deviceType: string;
  abstract supportedParameters: string[];
  
  protected isListening = false;
  protected callbacks: Array<(data: any) => void> = [];

  async isAvailable(): Promise<boolean> {
    return false;
  }

  async listen(callback: (data: any) => void): Promise<void> {
    this.callbacks.push(callback);
    this.isListening = true;
  }

  async stopListening(): Promise<void> {
    this.isListening = false;
    this.callbacks = [];
  }

  protected emit(data: any) {
    this.callbacks.forEach(cb => cb(data));
  }

  abstract parse(rawData: any): ParsedObservation[];

  toFHIR(observation: ParsedObservation, patientId: string): FHIRObservation {
    return {
      resourceType: 'Observation',
      status: 'final',
      code: {
        coding: [{
          system: 'http://loinc.org',
          code: observation.parameterCode,
          display: observation.parameterName
        }]
      },
      subject: {
        reference: `Patient/${patientId}`
      },
      effectiveDateTime: observation.timestamp.toISOString(),
      valueQuantity: {
        value: observation.value,
        unit: observation.unit,
        system: 'http://unitsofmeasure.org',
        code: observation.unit
      },
      device: {
        reference: `Device/${observation.deviceId}`,
        display: observation.deviceModel
      }
    };
  }

  qualityCheck(observation: ParsedObservation): QualityResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let qualityScore = 100;

    // Check for missing data
    if (!observation.value && observation.value !== 0) {
      issues.push('Missing value');
      qualityScore -= 50;
    }

    // Check confidence
    if (observation.confidence < 0.7) {
      issues.push('Low confidence reading');
      recommendations.push('Consider retaking measurement');
      qualityScore -= 20;
    }

    // Check timestamp freshness
    const ageMinutes = (Date.now() - observation.timestamp.getTime()) / 60000;
    if (ageMinutes > 5) {
      issues.push('Stale reading');
      recommendations.push('Reading is older than 5 minutes');
      qualityScore -= 10;
    }

    return {
      isValid: qualityScore >= 50,
      qualityScore: Math.max(0, qualityScore),
      issues,
      recommendations
    };
  }

  async getDeviceInfo(): Promise<{ model: string; firmware: string; serialNumber: string; batteryLevel?: number }> {
    return {
      model: 'Unknown',
      firmware: 'Unknown',
      serialNumber: 'Unknown'
    };
  }
}

/**
 * Pulse Oximeter Adapter (Masimo/Nonin compatible)
 */
export class PulseOximeterAdapter extends BaseDeviceAdapter {
  deviceType = 'pulse_oximeter';
  supportedParameters = ['59408-5', '8867-4']; // SpO2, Heart Rate

  async isAvailable(): Promise<boolean> {
    // Check for Web Bluetooth availability
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      return true;
    }
    return false;
  }

  parse(rawData: any): ParsedObservation[] {
    const observations: ParsedObservation[] = [];
    const timestamp = new Date();

    // Parse SpO2
    if (rawData.spo2 !== undefined) {
      observations.push({
        parameterCode: '59408-5',
        parameterName: 'Oxygen saturation',
        value: rawData.spo2,
        unit: '%',
        timestamp,
        deviceId: rawData.deviceId || 'pulse_ox_1',
        deviceModel: rawData.model || 'Pulse Oximeter',
        confidence: rawData.signalQuality || 0.9
      });
    }

    // Parse Heart Rate
    if (rawData.heartRate !== undefined) {
      observations.push({
        parameterCode: '8867-4',
        parameterName: 'Heart rate',
        value: rawData.heartRate,
        unit: 'bpm',
        timestamp,
        deviceId: rawData.deviceId || 'pulse_ox_1',
        deviceModel: rawData.model || 'Pulse Oximeter',
        confidence: rawData.signalQuality || 0.9
      });
    }

    // Parse Perfusion Index if available
    if (rawData.perfusionIndex !== undefined) {
      observations.push({
        parameterCode: '59467-1',
        parameterName: 'Perfusion index',
        value: rawData.perfusionIndex,
        unit: '%',
        timestamp,
        deviceId: rawData.deviceId || 'pulse_ox_1',
        deviceModel: rawData.model || 'Pulse Oximeter',
        confidence: rawData.signalQuality || 0.85
      });
    }

    return observations;
  }

  qualityCheck(observation: ParsedObservation): QualityResult {
    const baseResult = super.qualityCheck(observation);
    
    // SpO2 specific checks
    if (observation.parameterCode === '59408-5') {
      if (observation.value < 70 || observation.value > 100) {
        baseResult.issues.push('SpO2 value out of physiological range');
        baseResult.qualityScore -= 30;
        baseResult.isValid = false;
      }
    }

    // Heart rate specific checks
    if (observation.parameterCode === '8867-4') {
      if (observation.value < 30 || observation.value > 250) {
        baseResult.issues.push('Heart rate out of physiological range');
        baseResult.qualityScore -= 30;
        baseResult.isValid = false;
      }
    }

    return baseResult;
  }
}

/**
 * Blood Pressure Monitor Adapter (Omron compatible)
 */
export class BloodPressureAdapter extends BaseDeviceAdapter {
  deviceType = 'blood_pressure_monitor';
  supportedParameters = ['8480-6', '8462-4', '8867-4']; // Systolic, Diastolic, HR

  parse(rawData: any): ParsedObservation[] {
    const observations: ParsedObservation[] = [];
    const timestamp = new Date(rawData.timestamp || Date.now());
    const deviceId = rawData.deviceId || 'bp_monitor_1';
    const deviceModel = rawData.model || 'Blood Pressure Monitor';

    if (rawData.systolic !== undefined) {
      observations.push({
        parameterCode: '8480-6',
        parameterName: 'Systolic blood pressure',
        value: rawData.systolic,
        unit: 'mmHg',
        timestamp,
        deviceId,
        deviceModel,
        confidence: 0.95
      });
    }

    if (rawData.diastolic !== undefined) {
      observations.push({
        parameterCode: '8462-4',
        parameterName: 'Diastolic blood pressure',
        value: rawData.diastolic,
        unit: 'mmHg',
        timestamp,
        deviceId,
        deviceModel,
        confidence: 0.95
      });
    }

    if (rawData.pulse !== undefined) {
      observations.push({
        parameterCode: '8867-4',
        parameterName: 'Heart rate',
        value: rawData.pulse,
        unit: 'bpm',
        timestamp,
        deviceId,
        deviceModel,
        confidence: 0.9
      });
    }

    return observations;
  }

  qualityCheck(observation: ParsedObservation): QualityResult {
    const baseResult = super.qualityCheck(observation);

    // Systolic BP checks
    if (observation.parameterCode === '8480-6') {
      if (observation.value < 60 || observation.value > 260) {
        baseResult.issues.push('Systolic BP out of physiological range');
        baseResult.qualityScore -= 40;
        baseResult.isValid = false;
      }
    }

    // Diastolic BP checks
    if (observation.parameterCode === '8462-4') {
      if (observation.value < 30 || observation.value > 150) {
        baseResult.issues.push('Diastolic BP out of physiological range');
        baseResult.qualityScore -= 40;
        baseResult.isValid = false;
      }
    }

    return baseResult;
  }
}

/**
 * ECG Adapter (AliveCor/single-lead compatible)
 */
export class ECGAdapter extends BaseDeviceAdapter {
  deviceType = 'ecg';
  supportedParameters = ['8867-4', '8884-9']; // Heart Rate, PR Interval

  parse(rawData: any): ParsedObservation[] {
    const observations: ParsedObservation[] = [];
    const timestamp = new Date(rawData.timestamp || Date.now());
    const deviceId = rawData.deviceId || 'ecg_1';
    const deviceModel = rawData.model || 'ECG Monitor';

    if (rawData.heartRate !== undefined) {
      observations.push({
        parameterCode: '8867-4',
        parameterName: 'Heart rate',
        value: rawData.heartRate,
        unit: 'bpm',
        timestamp,
        deviceId,
        deviceModel,
        confidence: rawData.signalQuality || 0.85,
        rawData: rawData.waveform
      });
    }

    if (rawData.prInterval !== undefined) {
      observations.push({
        parameterCode: '8884-9',
        parameterName: 'PR interval',
        value: rawData.prInterval,
        unit: 'ms',
        timestamp,
        deviceId,
        deviceModel,
        confidence: rawData.signalQuality || 0.8
      });
    }

    if (rawData.qrsWidth !== undefined) {
      observations.push({
        parameterCode: '8625-6',
        parameterName: 'QRS duration',
        value: rawData.qrsWidth,
        unit: 'ms',
        timestamp,
        deviceId,
        deviceModel,
        confidence: rawData.signalQuality || 0.8
      });
    }

    return observations;
  }
}

/**
 * Glucose Meter Adapter
 */
export class GlucoseMeterAdapter extends BaseDeviceAdapter {
  deviceType = 'glucose_meter';
  supportedParameters = ['2339-0']; // Blood glucose

  parse(rawData: any): ParsedObservation[] {
    const observations: ParsedObservation[] = [];
    const timestamp = new Date(rawData.timestamp || Date.now());

    if (rawData.glucose !== undefined) {
      observations.push({
        parameterCode: '2339-0',
        parameterName: 'Glucose',
        value: rawData.glucose,
        unit: rawData.unit || 'mg/dL',
        timestamp,
        deviceId: rawData.deviceId || 'glucose_1',
        deviceModel: rawData.model || 'Glucose Meter',
        confidence: 0.95
      });
    }

    return observations;
  }

  qualityCheck(observation: ParsedObservation): QualityResult {
    const baseResult = super.qualityCheck(observation);

    if (observation.value < 20 || observation.value > 600) {
      baseResult.issues.push('Glucose value out of physiological range');
      baseResult.qualityScore -= 50;
      baseResult.isValid = false;
    }

    return baseResult;
  }
}

/**
 * Thermometer Adapter
 */
export class ThermometerAdapter extends BaseDeviceAdapter {
  deviceType = 'thermometer';
  supportedParameters = ['8310-5']; // Body temperature

  parse(rawData: any): ParsedObservation[] {
    const observations: ParsedObservation[] = [];
    const timestamp = new Date(rawData.timestamp || Date.now());

    let value = rawData.temperature;
    let unit = rawData.unit || 'Cel';

    // Convert Fahrenheit to Celsius if needed
    if (rawData.unit === 'degF' || rawData.unit === 'F') {
      value = (value - 32) * 5 / 9;
      unit = 'Cel';
    }

    if (value !== undefined) {
      observations.push({
        parameterCode: '8310-5',
        parameterName: 'Body temperature',
        value: Math.round(value * 10) / 10,
        unit,
        timestamp,
        deviceId: rawData.deviceId || 'temp_1',
        deviceModel: rawData.model || 'Thermometer',
        confidence: 0.95
      });
    }

    return observations;
  }

  qualityCheck(observation: ParsedObservation): QualityResult {
    const baseResult = super.qualityCheck(observation);

    if (observation.value < 30 || observation.value > 45) {
      baseResult.issues.push('Temperature out of physiological range');
      baseResult.qualityScore -= 50;
      baseResult.isValid = false;
    }

    return baseResult;
  }
}

/**
 * Device Adapter Registry
 */
export const deviceAdapterRegistry = {
  adapters: new Map<string, DeviceAdapter>(),

  register(adapter: DeviceAdapter) {
    this.adapters.set(adapter.deviceType, adapter);
    secureLog.log(`Registered device adapter: ${adapter.deviceType}`);
  },

  get(deviceType: string): DeviceAdapter | undefined {
    return this.adapters.get(deviceType);
  },

  getAll(): DeviceAdapter[] {
    return Array.from(this.adapters.values());
  },

  getSupportedParameters(): string[] {
    const params = new Set<string>();
    this.adapters.forEach(adapter => {
      adapter.supportedParameters.forEach(p => params.add(p));
    });
    return Array.from(params);
  }
};

// Register default adapters
deviceAdapterRegistry.register(new PulseOximeterAdapter());
deviceAdapterRegistry.register(new BloodPressureAdapter());
deviceAdapterRegistry.register(new ECGAdapter());
deviceAdapterRegistry.register(new GlucoseMeterAdapter());
deviceAdapterRegistry.register(new ThermometerAdapter());

export default deviceAdapterRegistry;
