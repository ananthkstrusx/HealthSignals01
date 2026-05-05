
-- Create table for proprietary formulae analyses
CREATE TABLE public.proprietary_formulae_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  fwcl_calibration JSONB NOT NULL DEFAULT '{}',
  voss_analysis JSONB NOT NULL DEFAULT '{}',
  phq_assessment JSONB NOT NULL DEFAULT '{}',
  fairness_metrics JSONB NOT NULL DEFAULT '{}',
  processing_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on the table
ALTER TABLE public.proprietary_formulae_analyses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage their own proprietary analyses" ON public.proprietary_formulae_analyses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Create updated_at trigger
CREATE TRIGGER update_proprietary_formulae_analyses_updated_at
  BEFORE UPDATE ON proprietary_formulae_analyses
  FOR EACH ROW EXECUTE FUNCTION update_pytorch_tables_updated_at();
