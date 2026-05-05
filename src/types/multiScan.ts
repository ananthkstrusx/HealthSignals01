/**
 * AI Biomarkers (Multiple Scans) - Type Definitions
 */

export interface ScanParticipant {
  id: string;
  user_id: string;
  profile_id: string;
  
  // Demographics
  full_name: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  
  // Anthropometry
  height_cm?: number;
  weight_kg?: number;
  bmi?: number;
  
  // Aadhar data
  aadhar_number_encrypted?: string;
  aadhar_scan_method?: 'ocr' | 'manual' | 'none';
  
  // Metadata
  onboarded_at: string;
  last_scan_date?: string;
  scan_count: number;
  status: 'active' | 'inactive' | 'archived';
  
  created_at: string;
  updated_at: string;
}

export interface ParticipantScan {
  id: string;
  scan_id: string;
  participant_id: string;
  biomarker_reading_id: string;
  
  scan_date: string;
  scan_duration_seconds: number;
  signal_quality_score?: number;
  retry_count: number;
  
  device_id?: string;
  lighting_score?: number;
  motion_stability_score?: number;
  
  status: 'in_progress' | 'completed' | 'failed' | 'invalid';
  
  created_at: string;
  updated_at: string;
}

export interface CloudSyncLog {
  id: string;
  participant_scan_id: string;
  
  sync_destination: 'supabase_storage' | 'external_api' | 'both';
  
  // Supabase Storage sync
  storage_bucket?: string;
  storage_path?: string;
  storage_url?: string;
  storage_sync_status?: 'pending' | 'in_progress' | 'success' | 'failed';
  storage_sync_error?: string;
  storage_synced_at?: string;
  
  // External API sync
  external_api_endpoint?: string;
  external_api_response?: string;
  external_sync_status?: 'pending' | 'in_progress' | 'success' | 'failed';
  external_sync_error?: string;
  external_synced_at?: string;
  
  // Versioning
  sync_version: number;
  data_snapshot?: any;
  
  // Retry tracking
  retry_count: number;
  max_retries: number;
  next_retry_at?: string;
  
  created_at: string;
  updated_at: string;
}

export interface AadharData {
  name?: string;
  dob?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  gender?: string;
  aadhar_number?: string;
}

export interface AnthropometryData {
  height_cm?: number;
  weight_kg?: number;
  bmi?: number;
  confidence?: number;
}
