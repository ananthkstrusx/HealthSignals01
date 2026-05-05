-- AI Population Health Module - Genomics Integration
-- Create genomic_profiles table
CREATE TABLE IF NOT EXISTS public.genomic_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  profile_type TEXT NOT NULL CHECK (profile_type IN ('WGS', 'WES', 'PGx')),
  linked_biomarker_scan_id UUID,
  ai_biomarker_summary_json JSONB DEFAULT '{}'::jsonb,
  file_url TEXT,
  file_hash TEXT,
  consent_status TEXT NOT NULL DEFAULT 'pending' CHECK (consent_status IN ('pending', 'granted', 'revoked')),
  consent_timestamp TIMESTAMP WITH TIME ZONE,
  upload_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  organization_id UUID,
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create genomic_risk_analysis table
CREATE TABLE IF NOT EXISTS public.genomic_risk_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  genomic_profile_id UUID NOT NULL REFERENCES public.genomic_profiles(id) ON DELETE CASCADE,
  biomarker_scan_id UUID,
  patient_id UUID NOT NULL,
  prs_scores JSONB DEFAULT '{}'::jsonb,
  combined_risk_flags JSONB DEFAULT '{}'::jsonb,
  cognitive_score_ref UUID,
  analysis_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  risk_level TEXT CHECK (risk_level IN ('low', 'moderate', 'high', 'critical')),
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 1),
  organization_id UUID,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create population_health_alerts table
CREATE TABLE IF NOT EXISTS public.population_health_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL CHECK (alert_type IN ('genomic', 'biomarker', 'combined', 'population_cluster')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT,
  affected_region TEXT,
  patient_count INTEGER DEFAULT 0,
  alert_data JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
  organization_id UUID,
  created_by UUID NOT NULL,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create population_analytics_cache table for performance
CREATE TABLE IF NOT EXISTS public.population_analytics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT UNIQUE NOT NULL,
  analysis_type TEXT NOT NULL,
  region TEXT,
  organization_id UUID,
  data JSONB NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.genomic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genomic_risk_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_analytics_cache ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for genomic_profiles
CREATE POLICY "Org admins and gov/ngo can access genomic profiles" ON public.genomic_profiles
  FOR ALL TO authenticated
  USING (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = genomic_profiles.organization_id)
    ))
  )
  WITH CHECK (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = genomic_profiles.organization_id)
    ))
  );

-- Create RLS policies for genomic_risk_analysis
CREATE POLICY "Org admins and gov/ngo can access risk analysis" ON public.genomic_risk_analysis
  FOR ALL TO authenticated
  USING (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = genomic_risk_analysis.organization_id)
    ))
  )
  WITH CHECK (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = genomic_risk_analysis.organization_id)
    ))
  );

-- Create RLS policies for population_health_alerts
CREATE POLICY "Org admins and gov/ngo can access alerts" ON public.population_health_alerts
  FOR ALL TO authenticated
  USING (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = population_health_alerts.organization_id)
    ))
  )
  WITH CHECK (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = population_health_alerts.organization_id)
    ))
  );

-- Create RLS policies for population_analytics_cache
CREATE POLICY "Org admins and gov/ngo can access analytics cache" ON public.population_analytics_cache
  FOR ALL TO authenticated
  USING (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = population_analytics_cache.organization_id)
    ))
  )
  WITH CHECK (
    public.is_admin_or_super_user() OR
    (EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('government', 'ngo', 'org_admin')
      AND (organization_id IS NULL OR organization_id = population_analytics_cache.organization_id)
    ))
  );

-- Create indexes for performance
CREATE INDEX idx_genomic_profiles_patient_id ON public.genomic_profiles(patient_id);
CREATE INDEX idx_genomic_profiles_organization_id ON public.genomic_profiles(organization_id);
CREATE INDEX idx_genomic_risk_analysis_patient_id ON public.genomic_risk_analysis(patient_id);
CREATE INDEX idx_genomic_risk_analysis_genomic_profile_id ON public.genomic_risk_analysis(genomic_profile_id);
CREATE INDEX idx_population_health_alerts_organization_id ON public.population_health_alerts(organization_id);
CREATE INDEX idx_population_analytics_cache_key ON public.population_analytics_cache(cache_key);

-- Create update triggers for updated_at columns
CREATE TRIGGER update_genomic_profiles_updated_at
  BEFORE UPDATE ON public.genomic_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_genomic_risk_analysis_updated_at
  BEFORE UPDATE ON public.genomic_risk_analysis
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_population_health_alerts_updated_at
  BEFORE UPDATE ON public.population_health_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

-- Create function to check genomic and biomarker consent
CREATE OR REPLACE FUNCTION public.check_multimodal_consent(p_patient_id UUID, p_genomic_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
DECLARE
  genomic_consent_valid BOOLEAN := false;
  biomarker_consent_valid BOOLEAN := false;
BEGIN
  -- Check genomic consent
  SELECT consent_status = 'granted' INTO genomic_consent_valid
  FROM public.genomic_profiles
  WHERE id = p_genomic_profile_id AND patient_id = p_patient_id;
  
  -- For now, assume biomarker consent is always valid if user has biomarker data
  -- This can be extended to check specific biomarker consent tables
  biomarker_consent_valid := true;
  
  RETURN genomic_consent_valid AND biomarker_consent_valid;
END;
$$;

-- Create function to validate population health access
CREATE OR REPLACE FUNCTION public.can_access_population_health()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'government', 'ngo', 'org_admin')
  );
$$;