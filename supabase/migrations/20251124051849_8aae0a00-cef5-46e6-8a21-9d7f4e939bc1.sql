-- Senior medication master table for onboarding
CREATE TABLE IF NOT EXISTS public.senior_medication_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL,
  medication_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  route TEXT NOT NULL,
  prescribed_by TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  instructions TEXT,
  side_effects TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Senior health documents table
CREATE TABLE IF NOT EXISTS public.senior_health_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL,
  document_name TEXT NOT NULL,
  document_type TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  uploaded_by UUID,
  upload_date TIMESTAMPTZ DEFAULT now(),
  accessible_to TEXT[] DEFAULT '{}',
  consent_required BOOLEAN DEFAULT true,
  consent_granted_by UUID,
  consent_granted_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Senior profile extended info for onboarding
CREATE TABLE IF NOT EXISTS public.senior_profiles_extended (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL UNIQUE,
  admission_date DATE,
  room_number TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  emergency_contact_relationship TEXT,
  primary_physician TEXT,
  primary_physician_phone TEXT,
  insurance_provider TEXT,
  insurance_policy_number TEXT,
  allergies TEXT[],
  chronic_conditions TEXT[],
  mobility_status TEXT,
  diet_restrictions TEXT[],
  special_care_needs TEXT,
  onboarded_by UUID,
  onboarding_completed BOOLEAN DEFAULT false,
  onboarding_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_senior_medication_master_senior_id ON public.senior_medication_master(senior_id);
CREATE INDEX IF NOT EXISTS idx_senior_medication_master_active ON public.senior_medication_master(is_active);
CREATE INDEX IF NOT EXISTS idx_senior_health_documents_senior_id ON public.senior_health_documents(senior_id);
CREATE INDEX IF NOT EXISTS idx_senior_profiles_extended_senior_id ON public.senior_profiles_extended(senior_id);

-- Triggers for updated_at
CREATE TRIGGER update_senior_medication_master_updated_at
  BEFORE UPDATE ON public.senior_medication_master
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_senior_health_documents_updated_at
  BEFORE UPDATE ON public.senior_health_documents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_senior_profiles_extended_updated_at
  BEFORE UPDATE ON public.senior_profiles_extended
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies
ALTER TABLE public.senior_medication_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_health_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_profiles_extended ENABLE ROW LEVEL SECURITY;

-- Medication master policies - using existing helper function
CREATE POLICY "Medical staff can view medications"
  ON public.senior_medication_master FOR SELECT
  TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can insert medications"
  ON public.senior_medication_master FOR INSERT
  TO authenticated
  WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can update medications"
  ON public.senior_medication_master FOR UPDATE
  TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- Health documents policies
CREATE POLICY "Authorized users can view documents"
  ON public.senior_health_documents FOR SELECT
  TO authenticated
  USING (
    senior_id = auth.uid() OR
    public.is_medical_staff_secure(auth.uid()) OR 
    public.is_admin_or_super_user()
  );

CREATE POLICY "Medical staff can upload documents"
  ON public.senior_health_documents FOR INSERT
  TO authenticated
  WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can update documents"
  ON public.senior_health_documents FOR UPDATE
  TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

-- Extended profile policies
CREATE POLICY "Seniors and medical staff can view extended profiles"
  ON public.senior_profiles_extended FOR SELECT
  TO authenticated
  USING (
    senior_id = auth.uid() OR
    public.is_medical_staff_secure(auth.uid()) OR 
    public.is_admin_or_super_user()
  );

CREATE POLICY "Medical staff can create extended profiles"
  ON public.senior_profiles_extended FOR INSERT
  TO authenticated
  WITH CHECK (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());

CREATE POLICY "Medical staff can update extended profiles"
  ON public.senior_profiles_extended FOR UPDATE
  TO authenticated
  USING (public.is_medical_staff_secure(auth.uid()) OR public.is_admin_or_super_user());