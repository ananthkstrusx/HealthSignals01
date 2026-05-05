-- Create table for comprehensive GCOBI input parameters
CREATE TABLE ai_gcobi_parameters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  
  -- Clinical Data Layer
  clinical_data JSONB NOT NULL DEFAULT '{}',
  
  -- Diagnostic Data Layer  
  diagnostic_data JSONB NOT NULL DEFAULT '{}',
  
  -- AI Services Data
  ai_biomarkers JSONB NOT NULL DEFAULT '{}',
  ai_disease_progression JSONB NOT NULL DEFAULT '{}',
  ai_ecg JSONB NOT NULL DEFAULT '{}',
  ai_cognitive JSONB NOT NULL DEFAULT '{}',
  ai_dermatology JSONB NOT NULL DEFAULT '{}',
  ai_symptoms JSONB NOT NULL DEFAULT '{}',
  ai_imaging JSONB NOT NULL DEFAULT '{}',
  ai_document_intelligence JSONB NOT NULL DEFAULT '{}',
  
  -- Auto-populated Proprietary Formulae
  css_score NUMERIC,
  vss_score NUMERIC, 
  api_score NUMERIC,
  wcorr_score NUMERIC,
  
  -- GCOBI Parameters
  raw_biomarker_value NUMERIC NOT NULL,
  genotype_melanin_index NUMERIC NOT NULL,
  optical_melanin_index NUMERIC NOT NULL,
  alpha_coefficient NUMERIC NOT NULL DEFAULT 0.15,
  beta_coefficient NUMERIC NOT NULL DEFAULT 0.25,
  corrected_value NUMERIC,
  
  -- Metadata
  population_ancestry TEXT,
  calibration_method TEXT DEFAULT 'GCOBI',
  confidence_score NUMERIC,
  processing_metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE ai_gcobi_parameters ENABLE ROW LEVEL SECURITY;

-- RLS Policies - restrict to authorized emails only
CREATE POLICY "GCOBI access for authorized emails only" 
ON ai_gcobi_parameters 
FOR ALL 
USING (
  (auth.jwt() ->> 'email'::text) = ANY (ARRAY[
    'asubramanian@trustr.ai'::text, 
    'asubramanian@forecura.ai'::text
  ])
)
WITH CHECK (
  (auth.jwt() ->> 'email'::text) = ANY (ARRAY[
    'asubramanian@trustr.ai'::text, 
    'asubramanian@forecura.ai'::text
  ])
);

-- Create trigger for updated_at
CREATE TRIGGER update_ai_gcobi_parameters_updated_at
  BEFORE UPDATE ON ai_gcobi_parameters
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_ai_gcobi_parameters_user_id ON ai_gcobi_parameters(user_id);
CREATE INDEX idx_ai_gcobi_parameters_created_at ON ai_gcobi_parameters(created_at);
CREATE INDEX idx_ai_gcobi_parameters_population ON ai_gcobi_parameters(population_ancestry);