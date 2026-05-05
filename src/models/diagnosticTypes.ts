
// Define all diagnostic data types

export interface LaboratoryCategory {
  id: string;
  name: string;
  description: string | null;
}

export interface LaboratoryGroup {
  id: string;
  name: string;
  description: string | null;
  category_id: string;
}

export interface LaboratoryTest {
  id: string;
  name: string;
  abbreviation: string | null;
  unit: string | null;
  reference_low: number | null;
  reference_high: number | null;
  group_id: string;
  is_pathogen_marker: boolean;
  pathogen_type: string | null;
  description: string | null;
}

export interface LaboratoryResult {
  id: string;
  user_id: string;
  test_id: string;
  test_date: string;
  numeric_value: number | null;
  result_text: string | null;
  unit: string | null;
  is_abnormal: boolean | null;
  notes: string | null;
  status: string | null;
  test: LaboratoryTest | null;
}

export interface RadiologyTest {
  id: string;
  user_id: string;
  test_name: string;
  test_date: string;
  results: string | null;
  diagnosis: string | null;
  icd_code: string | null;
  is_liver_imaging: boolean;
  fatty_liver_present: boolean;
  fatty_liver_stage: string | null;
  referring_physician: string | null;
  notes: string | null;
  source: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CancerMarker {
  id: string;
  user_id: string;
  name: string;
  marker_value: string | null;
  detection_date: string | null;
  icd_code: string | null;
  description: string | null;
  notes: string | null;
  category: string | null;
}

export interface Comorbidity {
  id: string;
  user_id: string;
  name: string;
  icd10: string | null;
  category: string | null;
  diagnosed_on: string | null;
  status: string;
  notes: string | null;
}

export interface Medication {
  id: string;
  user_id: string;
  name: string;
  dosage: string | null;
  frequency: string | null;
  start_date: string | null;
  end_date: string | null;
  active: boolean;
  notes: string | null;
}
