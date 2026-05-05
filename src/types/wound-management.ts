export interface WoundPatient {
  id: string;
  user_id: string;
  full_name: string;
  age?: number;
  sex?: string;
  mrn?: string;
  comorbidities: Record<string, any>;
  risk_scores: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface WoundSession {
  id: string;
  patient_id: string;
  user_id: string;
  session_timestamp: string;
  location_on_body?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface WoundImage {
  id: string;
  session_id: string;
  image_url: string;
  metadata_json: Record<string, any>;
  qc_status: 'pending' | 'pass' | 'fail';
  qc_issues: string[];
  device_type?: string;
  focal_length?: number;
  exposure_time?: number;
  distance_cm?: number;
  has_scale_marker: boolean;
  created_at: string;
}

export interface WoundAIResult {
  id: string;
  session_id: string;
  image_id: string;
  mask_rle?: string;
  mask_url?: string;
  area_cm2?: number;
  perimeter_cm?: number;
  long_axis_cm?: number;
  short_axis_cm?: number;
  volume_cm3?: number;
  tissue_breakdown: Record<string, any>;
  epithelial_percent?: number;
  granulation_percent?: number;
  slough_percent?: number;
  necrotic_percent?: number;
  erythema_detected: boolean;
  maceration_detected: boolean;
  edema_detected: boolean;
  peri_wound_score?: number;
  push_score?: number;
  time_score: Record<string, any>;
  healing_velocity?: number;
  infection_risk_score?: number;
  infection_indicators: any[];
  healing_prediction: Record<string, any>;
  predicted_healing_days?: number;
  healing_trajectory?: string;
  model_version?: string;
  confidence_score?: number;
  processing_time_ms?: number;
  created_at: string;
  updated_at: string;
}

export interface WoundCorrection {
  id: string;
  result_id: string;
  corrected_by: string;
  correction_type: string;
  original_mask?: string;
  corrected_mask?: string;
  original_measurements: Record<string, any>;
  corrected_measurements: Record<string, any>;
  notes?: string;
  created_at: string;
}

export interface CaptureQualityCheck {
  isBlurry: boolean;
  hasGlare: boolean;
  hasShadows: boolean;
  isLowLight: boolean;
  hasScaleMarker: boolean;
  overallQuality: 'good' | 'poor' | 'acceptable';
  issues: string[];
}
