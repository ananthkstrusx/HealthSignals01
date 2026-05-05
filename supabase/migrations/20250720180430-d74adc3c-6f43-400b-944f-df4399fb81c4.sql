
-- Create table for storing lovable prompt interactions
CREATE TABLE public.lovable_prompt_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL,
  language TEXT NOT NULL,
  emotional_tone TEXT NOT NULL,
  engagement_score NUMERIC,
  interaction_context TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.lovable_prompt_interactions ENABLE ROW LEVEL SECURITY;

-- Create policies for lovable_prompt_interactions
CREATE POLICY "Users can view their own prompt interactions" 
  ON public.lovable_prompt_interactions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own prompt interactions" 
  ON public.lovable_prompt_interactions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own prompt interactions" 
  ON public.lovable_prompt_interactions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own prompt interactions" 
  ON public.lovable_prompt_interactions 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_lovable_prompt_interactions_user_id ON public.lovable_prompt_interactions(user_id);
CREATE INDEX idx_lovable_prompt_interactions_language ON public.lovable_prompt_interactions(language);
CREATE INDEX idx_lovable_prompt_interactions_created_at ON public.lovable_prompt_interactions(created_at DESC);

-- Add trigger for updated_at timestamp
CREATE TRIGGER update_lovable_prompt_interactions_updated_at
  BEFORE UPDATE ON public.lovable_prompt_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
