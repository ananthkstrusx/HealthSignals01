
export type WearablePlatform = 'apple_health' | 'fitbit' | 'oura_ring' | 'google_fit';

export type MeasurementDevice = 'omron' | 'polar_verity_sense' | 'ihealth' | 'withings' | 'other';

export interface WearablePlatformInfo {
  id: string;
  name: string;
  icon: string;
  description: string;
  connectUrl?: string;
  learnMoreUrl?: string;
  dataTypes: string[];
  authType: 'oauth' | 'credentials' | 'none';
  credentials?: {
    fields: {
      name: string;
      key: string;
      type: 'text' | 'password' | 'email';
      required: boolean;
      placeholder?: string;
    }[];
  };
}

export interface MeasurementDeviceInfo {
  id: MeasurementDevice;
  name: string;
  icon: string;
  description: string;
  connectInstructions: string;
  learnMoreUrl?: string;
  measuredParameters: string[];
  connectionType: 'bluetooth' | 'wifi' | 'manual' | 'usb';
  credentials?: {
    fields: {
      name: string;
      key: string;
      type: 'text' | 'password';
      required: boolean;
      placeholder?: string;
    }[];
  };
}

export interface UserWearableConnection {
  id: string;
  user_id: string;
  platform: WearablePlatform;
  is_connected: boolean;
  last_sync_at?: string;
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
  access_token?: string;
  refresh_token?: string;
  token_expires_at?: string;
  credentials?: Record<string, string>;
}

export interface UserMeasurementDevice {
  id: string;
  user_id: string;
  device_type: MeasurementDevice;
  device_name: string;
  device_id?: string;
  model?: string;
  is_active: boolean;
  last_connected_at?: string;
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
  credentials?: Record<string, string>;
}

export interface HealthDataSync {
  id: string;
  user_id: string;
  source: string;
  data_types: string[];
  records_count: number;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  error_message?: string;
  created_at: string;
}

export interface DataSyncResult {
  success: boolean;
  recordsCount: number;
  dataTypes: string[];
  errorMessage?: string;
}

export interface WearablePlatformSettings {
  autoSync: boolean;
  syncFrequency: 'hourly' | 'daily' | 'weekly';
  dataTypesToSync: string[];
  notifications: boolean;
  credentials?: Record<string, string>;
}

export interface MeasurementDeviceSettings {
  defaultUnit: string;
  autoConnect: boolean;
  notifications: boolean;
  customFields: Record<string, any>;
  credentials?: Record<string, string>;
}

// New types for wearable and device data
export interface WearableHealthData {
  id: string;
  user_id: string;
  platform: string;
  data_type: string;
  timestamp: string;
  value: number;
  unit?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface DeviceMeasurementData {
  id: string;
  user_id: string;
  device_id?: string;
  device_type: string;
  measurement_type: string;
  timestamp: string;
  value: number;
  unit?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export type DataTimeRange = '24h' | '7d' | '30d' | '90d' | 'custom';
