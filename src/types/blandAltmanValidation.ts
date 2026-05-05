
export interface BlandAltmanValidation {
  id: string;
  user_id: string;
  biomarker_name: string;
  prediction_values: number[];
  reference_values: number[];
  mean_difference: number;
  std_difference: number;
  upper_loa: number;
  lower_loa: number;
  correlation_coefficient?: number;
  validation_date: string;
  sample_size: number;
  validation_prompt?: string;
  created_at: string;
  updated_at: string;
}

export interface BlandAltmanResult {
  mean_difference: number;
  std_difference: number;
  upper_loa: number;
  lower_loa: number;
  correlation_coefficient: number;
  sample_size: number;
}

export interface ValidationBiomarker {
  name: string;
  emoji: string;
  prompt: string;
  unit?: string;
}
