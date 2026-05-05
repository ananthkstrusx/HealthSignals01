
export interface Threshold {
  id: string;
  user_id: string | null;
  parameter_name: string;
  parameter_type: string;
  min_value: number | null;
  max_value: number | null;
  unit: string | null;
  age_range_min: number | null;
  age_range_max: number | null;
  gender: string;
  diagnosis_codes: string[] | null;
  approval_status: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  created_by: string;
  approved_by: string | null;
  approved_at: string | null;
  patient_name?: string;
}

export interface ThresholdsListProps {
  thresholds: Threshold[];
  loading: boolean;
  onUpdate: () => void;
}

export interface CreateThresholdFormData {
  patient_id: string;
  parameter_type: string;
  parameter_category: string;
  parameter_group: string;
  parameter_name: string;
  min_value: string;
  max_value: string;
  unit: string;
  notes: string;
}
