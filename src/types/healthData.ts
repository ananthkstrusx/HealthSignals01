
// Health data interfaces for blood work, vital signs, and measurements

export interface BloodWorkEntry {
  id: string;
  user_id: string;
  date: string;
  glucose_level?: number;
  hdl?: number;
  ldl?: number;
  a1c?: number;
  total_cholesterol?: number;
  triglycerides?: number;
  created_at: string;
  updated_at: string;
}

export interface VitalSignEntry {
  id: string;
  user_id: string;
  date: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  respiratory_rate?: number;
  oxygen_saturation?: number;
  temperature?: number;
  pulse_rhythm?: string;
  created_at: string;
  updated_at: string;
}

export interface MeasurementEntry {
  id: string;
  user_id: string;
  date: string;
  weight?: number;
  height?: number;
  bmi?: number;
  body_fat_percentage?: number;
  waist_circumference?: number;
  weight_changed?: boolean;
  weight_change_amount?: number;
  weight_change_unit?: 'kg' | 'lb';
  created_at: string;
  updated_at: string;
}

export interface HealthDataEntry {
  id: string;
  user_id: string;
  date: string;
  type: 'blood_work' | 'vital_signs' | 'measurement';
  value: number;
  unit: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
