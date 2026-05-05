// Popular ECG Machine Integrations
export type ECGManufacturer = 
  | 'ge_healthcare'
  | 'philips'
  | 'welch_allyn'
  | 'alivecor'
  | 'biotelemetry'
  | 'irhythm_zio'
  | 'schiller'
  | 'nihon_kohden'
  | 'fukuda_denshi'
  | 'mortara';

export interface ECGDevice {
  id: string;
  manufacturer: ECGManufacturer;
  model: string;
  serialNumber: string;
  apiEndpoint?: string;
  apiKey?: string;
  connectionStatus: 'connected' | 'disconnected' | 'error';
  lastSync?: string;
  capabilities: DeviceCapabilities;
}

export interface DeviceCapabilities {
  leadCount: number;
  samplingRate: number;
  realTimeStreaming: boolean;
  storedDataAccess: boolean;
  annotations: boolean;
}

export interface ECGDeviceData {
  deviceId: string;
  timestamp: string;
  leadData: Record<string, number[]>;
  heartRate: number;
  annotations?: string[];
  metadata: Record<string, any>;
}

// Device configurations for popular manufacturers
export const DEVICE_MODELS = {
  ge_healthcare: [
    { model: 'MAC 5500 HD', leadCount: 12, samplingRate: 500, description: 'Advanced 12-lead ECG' },
    { model: 'MAC 2000', leadCount: 12, samplingRate: 500, description: 'Portable ECG system' },
    { model: 'CardioSoft', leadCount: 12, samplingRate: 1000, description: 'Diagnostic workstation' }
  ],
  philips: [
    { model: 'PageWriter TC70', leadCount: 12, samplingRate: 500, description: 'Cardiograph system' },
    { model: 'IntelliVue MX40', leadCount: 5, samplingRate: 500, description: 'Patient monitor' },
    { model: 'DXL 16', leadCount: 16, samplingRate: 1000, description: 'Algorithm ECG' }
  ],
  welch_allyn: [
    { model: 'CP 150', leadCount: 12, samplingRate: 500, description: 'Resting ECG' },
    { model: 'CP 200', leadCount: 12, samplingRate: 500, description: 'Interpretation ECG' }
  ],
  alivecor: [
    { model: 'KardiaMobile 6L', leadCount: 6, samplingRate: 300, description: 'Personal ECG' },
    { model: 'KardiaMobile', leadCount: 1, samplingRate: 300, description: 'Single-lead ECG' }
  ],
  biotelemetry: [
    { model: 'MCOT Patch', leadCount: 3, samplingRate: 200, description: 'Mobile cardiac telemetry' },
    { model: 'ePatch', leadCount: 2, samplingRate: 200, description: 'Extended Holter' }
  ],
  irhythm_zio: [
    { model: 'Zio XT', leadCount: 1, samplingRate: 200, description: 'Patch monitor' },
    { model: 'Zio AT', leadCount: 1, samplingRate: 200, description: 'Arrhythmia detection' }
  ],
  schiller: [
    { model: 'CARDIOVIT AT-102 G2', leadCount: 12, samplingRate: 500, description: 'Interpretive ECG' },
    { model: 'CARDIOVIT FT-1', leadCount: 12, samplingRate: 1000, description: 'Stress test system' }
  ],
  nihon_kohden: [
    { model: 'Cardiofax S', leadCount: 12, samplingRate: 500, description: 'ECG system' },
    { model: 'ECG-2450', leadCount: 12, samplingRate: 1000, description: 'Digital ECG' }
  ],
  fukuda_denshi: [
    { model: 'FCP-8800', leadCount: 12, samplingRate: 500, description: 'Cardimax' },
    { model: 'FX-8322', leadCount: 12, samplingRate: 1000, description: 'Diagnostic ECG' }
  ],
  mortara: [
    { model: 'ELI 250c', leadCount: 12, samplingRate: 500, description: 'Resting ECG' },
    { model: 'BURDICK ATRIA 6100', leadCount: 12, samplingRate: 1000, description: 'Interpretive ECG' }
  ]
};

export class ECGDeviceIntegrationService {
  // Simulate API connection to device
  static async connectDevice(device: Partial<ECGDevice>): Promise<ECGDevice> {
    console.log(`Connecting to ${device.manufacturer} device...`);
    
    // Simulate API connection delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const capabilities = this.getDeviceCapabilities(device.manufacturer!, device.model!);
    
    return {
      id: `${device.manufacturer}_${Date.now()}`,
      manufacturer: device.manufacturer!,
      model: device.model!,
      serialNumber: device.serialNumber || this.generateSerialNumber(),
      apiEndpoint: device.apiEndpoint,
      apiKey: device.apiKey,
      connectionStatus: 'connected',
      lastSync: new Date().toISOString(),
      capabilities
    };
  }

  static async disconnectDevice(deviceId: string): Promise<void> {
    console.log(`Disconnecting device ${deviceId}...`);
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  static async streamECGData(device: ECGDevice): Promise<ECGDeviceData> {
    // Simulate real-time ECG data streaming
    const leadData: Record<string, number[]> = {};
    const leadCount = device.capabilities.leadCount;
    const sampleCount = 250; // 5 seconds at 50Hz for display

    // Standard 12-lead ECG lead names
    const leadNames = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
    
    for (let i = 0; i < Math.min(leadCount, leadNames.length); i++) {
      leadData[leadNames[i]] = this.generateECGWaveform(sampleCount, device.manufacturer);
    }

    const heartRate = Math.floor(Math.random() * 40) + 60; // 60-100 bpm

    return {
      deviceId: device.id,
      timestamp: new Date().toISOString(),
      leadData,
      heartRate,
      annotations: device.capabilities.annotations ? this.generateAnnotations() : undefined,
      metadata: {
        manufacturer: device.manufacturer,
        model: device.model,
        samplingRate: device.capabilities.samplingRate,
        signalQuality: Math.random() * 30 + 70 // 70-100%
      }
    };
  }

  private static getDeviceCapabilities(manufacturer: ECGManufacturer, model: string): DeviceCapabilities {
    const modelConfig = DEVICE_MODELS[manufacturer]?.find(m => m.model === model);
    
    return {
      leadCount: modelConfig?.leadCount || 12,
      samplingRate: modelConfig?.samplingRate || 500,
      realTimeStreaming: true,
      storedDataAccess: manufacturer !== 'alivecor', // Most support stored data except consumer devices
      annotations: ['ge_healthcare', 'philips', 'schiller'].includes(manufacturer)
    };
  }

  private static generateSerialNumber(): string {
    return `SN${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  private static generateECGWaveform(sampleCount: number, manufacturer: ECGManufacturer): number[] {
    const waveform: number[] = [];
    const baselineNoise = manufacturer === 'alivecor' ? 0.05 : 0.02; // Consumer devices have more noise
    
    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleCount;
      
      // P wave (0.12s)
      const pWave = t < 0.12 ? Math.sin(t * Math.PI / 0.12) * 0.15 : 0;
      
      // QRS complex (0.08s) - appears at 0.16s
      const qrsStart = 0.16;
      const qrsEnd = 0.24;
      let qrsWave = 0;
      if (t >= qrsStart && t < qrsEnd) {
        const qrsT = (t - qrsStart) / (qrsEnd - qrsStart);
        if (qrsT < 0.3) {
          qrsWave = -0.2; // Q wave
        } else if (qrsT < 0.6) {
          qrsWave = 1.0; // R wave
        } else {
          qrsWave = -0.3; // S wave
        }
      }
      
      // T wave (0.16s) - appears at 0.32s
      const tWaveStart = 0.32;
      const tWaveEnd = 0.48;
      const tWave = (t >= tWaveStart && t < tWaveEnd) 
        ? Math.sin((t - tWaveStart) * Math.PI / (tWaveEnd - tWaveStart)) * 0.3 
        : 0;
      
      // Add baseline noise
      const noise = (Math.random() - 0.5) * baselineNoise;
      
      waveform.push(pWave + qrsWave + tWave + noise);
    }
    
    return waveform;
  }

  private static generateAnnotations(): string[] {
    const possibleAnnotations = [
      'Normal sinus rhythm',
      'Sinus bradycardia',
      'Sinus tachycardia',
      'Premature ventricular contraction',
      'Atrial fibrillation'
    ];
    
    return [possibleAnnotations[Math.floor(Math.random() * possibleAnnotations.length)]];
  }

  // Convert device-specific format to standardized format
  static async convertToStandardFormat(
    manufacturer: ECGManufacturer,
    rawData: any
  ): Promise<ECGDeviceData> {
    // Each manufacturer has different data formats
    // This method would handle conversion logic for each
    switch (manufacturer) {
      case 'ge_healthcare':
        return this.convertGEFormat(rawData);
      case 'philips':
        return this.convertPhilipsFormat(rawData);
      case 'alivecor':
        return this.convertAliveCorFormat(rawData);
      // Add more conversions as needed
      default:
        return rawData;
    }
  }

  private static convertGEFormat(rawData: any): ECGDeviceData {
    // GE Healthcare specific format conversion
    return {
      deviceId: rawData.deviceId,
      timestamp: rawData.acquisitionTime,
      leadData: rawData.waveforms,
      heartRate: rawData.vitalSigns?.heartRate || 0,
      annotations: rawData.interpretations,
      metadata: {
        ...rawData.deviceInfo,
        signalQuality: rawData.quality
      }
    };
  }

  private static convertPhilipsFormat(rawData: any): ECGDeviceData {
    // Philips specific format conversion
    return {
      deviceId: rawData.device?.id,
      timestamp: rawData.timestamp,
      leadData: rawData.ecgData,
      heartRate: rawData.hr,
      metadata: {
        ...rawData.device,
        signalQuality: rawData.sqIndex
      }
    };
  }

  private static convertAliveCorFormat(rawData: any): ECGDeviceData {
    // AliveCor KardiaMobile specific format conversion
    return {
      deviceId: rawData.deviceSerial,
      timestamp: rawData.recordedAt,
      leadData: {
        'I': rawData.leadI || [],
        'II': rawData.leadII || [],
        'III': rawData.leadIII || []
      },
      heartRate: rawData.averageHR,
      metadata: {
        deviceType: 'KardiaMobile',
        signalQuality: rawData.confidence
      }
    };
  }
}
