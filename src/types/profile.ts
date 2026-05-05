/**
 * Profile type definitions
 */

export interface Profile {
  id: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  permanent_address?: string;
  city?: string;
  state?: string;
  country?: string;
  timezone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  blood_type?: string;
  height_value?: number;
  height_unit?: string;
  weight_value?: number;
  weight_unit?: string;
  bmi?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  heart_rate?: number;
  medical_id?: string;
  clinical?: any;
  role?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  national_id?: string;
  ssn?: string;
  faith?: string[];
  created_at?: string;
  updated_at?: string;
}
