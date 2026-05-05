
export interface ApplicationPage {
  id: string;
  page_key: string;
  page_name: string;
  page_description?: string;
  category: string;
  route_path?: string;
  requires_consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface PageConsent {
  id: string;
  patient_id: string;
  medical_team_member_id: string;
  page_key: string;
  granted: boolean;
  granted_at?: string;
  revoked_at?: string;
  expires_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
