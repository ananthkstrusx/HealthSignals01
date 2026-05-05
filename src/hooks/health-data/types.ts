
export type TimeframeFilter = 'week' | 'month' | 'year' | 'all';

export type VitalSignSourceType = 'self_test' | 'nurse_provider' | 'ai_scan' | 'import';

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
  source_type?: VitalSignSourceType;
  recorded_by?: string;
  recorder_name?: string;
  device_type?: string;
  notes?: string;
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

export type VitalSigns = {
  bloodPressureSystolic: string;
  bloodPressureDiastolic: string;
  heartRate: string;
  respiratoryRate: string;
  temperature: string;
  oxygenSaturation: string;
  pulseRhythm: string;
};

export interface ManualVitalSignsInput {
  bloodPressureSystolic: string;
  bloodPressureDiastolic: string;
  heartRate: string;
  oxygenSaturation: string;
  sourceType: 'self_test' | 'nurse_provider';
  readingDate: Date;
  readingTime: string;
  deviceType?: string;
  notes?: string;
}

export type Measurements = {
  weight: string;
  height: string;
  bmi: string;
  waistCircumference: string;
  bodyFatPercentage: string;
  weightChanged: boolean;
  weightChangeAmount: string;
  weightChangeUnit: 'kg' | 'lb';
};

export interface HealthDataFormProps {
  title: string;
  onCancel: () => void;
  onSubmit: (formData: any) => Promise<boolean>;
  fields: Array<{
    name: string;
    label: string;
    type: string;
    placeholder: string;
    step?: string;
  }>;
}

export type HealthEntry = VitalSignEntry | MeasurementEntry | BloodWorkEntry;
