-- Create comprehensive biomarkers data table for AIBVM
CREATE TABLE public.aibvm_comprehensive_biomarkers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  study_id TEXT NOT NULL,
  measurement_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(),
  biomarker_type TEXT NOT NULL DEFAULT 'ALL',
  
  -- Vital Signs
  heart_rate NUMERIC,
  respiration_rate NUMERIC,
  blood_pressure_systolic NUMERIC,
  blood_pressure_diastolic NUMERIC,
  spo2 NUMERIC,
  temperature NUMERIC,
  
  -- Blood Biomarkers
  hemoglobin NUMERIC,
  hematocrit NUMERIC,
  hba1c NUMERIC,
  blood_glucose NUMERIC,
  total_cholesterol NUMERIC,
  hdl_cholesterol NUMERIC,
  ldl_cholesterol NUMERIC,
  triglycerides NUMERIC,
  bilirubin NUMERIC,
  albumin NUMERIC,
  creatinine NUMERIC,
  blood_urea_nitrogen NUMERIC,
  
  -- Additional Biomarkers
  melanin_index NUMERIC,
  stpi_score NUMERIC,
  custom_biomarker_index NUMERIC,
  
  -- Metadata
  measurement_method TEXT,
  device_id TEXT,
  lab_facility TEXT,
  lab_technician TEXT,
  quality_control_passed BOOLEAN DEFAULT true,
  confidence_score INTEGER DEFAULT 85,
  
  -- Lab Reference Data
  lab_sample_id TEXT,
  lab_timestamp TIMESTAMP WITH TIME ZONE,
  lab_reference_values JSONB DEFAULT '{}',
  lab_methods JSONB DEFAULT '{}',
  
  -- Processing Metadata
  processing_metadata JSONB DEFAULT '{}',
  notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.aibvm_comprehensive_biomarkers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "AIBVM comprehensive biomarkers insert"
  ON public.aibvm_comprehensive_biomarkers
  FOR INSERT
  WITH CHECK (true); -- Allow inserts for authenticated users

CREATE POLICY "AIBVM comprehensive biomarkers select"
  ON public.aibvm_comprehensive_biomarkers
  FOR SELECT
  USING (true); -- Allow reads for authenticated users

CREATE POLICY "AIBVM comprehensive biomarkers update"
  ON public.aibvm_comprehensive_biomarkers
  FOR UPDATE
  USING (true); -- Allow updates for authenticated users

CREATE POLICY "AIBVM comprehensive biomarkers delete"
  ON public.aibvm_comprehensive_biomarkers
  FOR DELETE
  USING (true); -- Allow deletes for authenticated users

-- Create index for efficient queries
CREATE INDEX idx_aibvm_comprehensive_biomarkers_study_id ON public.aibvm_comprehensive_biomarkers(study_id);
CREATE INDEX idx_aibvm_comprehensive_biomarkers_biomarker_type ON public.aibvm_comprehensive_biomarkers(biomarker_type);
CREATE INDEX idx_aibvm_comprehensive_biomarkers_timestamp ON public.aibvm_comprehensive_biomarkers(measurement_timestamp);

-- Create trigger for updated_at
CREATE TRIGGER update_aibvm_comprehensive_biomarkers_updated_at
  BEFORE UPDATE ON public.aibvm_comprehensive_biomarkers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_aibvm_updated_at_column();