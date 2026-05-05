
-- Add missing columns to ai_cognitive_assessments table for PyTorch enhanced features
ALTER TABLE public.ai_cognitive_assessments 
ADD COLUMN IF NOT EXISTS feature_weights JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS neural_correlates JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS visuospatial_score INTEGER,
ADD COLUMN IF NOT EXISTS executive_score INTEGER,
ADD COLUMN IF NOT EXISTS detailed_analysis TEXT;

-- Update the table to ensure all required columns exist for the enhanced cognitive assessment
ALTER TABLE public.ai_cognitive_assessments 
ALTER COLUMN raw_data DROP NOT NULL;
