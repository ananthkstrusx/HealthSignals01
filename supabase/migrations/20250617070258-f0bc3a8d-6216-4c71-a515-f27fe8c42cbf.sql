
-- Create table for storing multilingual processing history
CREATE TABLE public.multilingual_processing_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  input_text TEXT NOT NULL,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  processing_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  processing_duration INTEGER NOT NULL DEFAULT 0,
  emotional_score NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for storing multilingual usage analytics
CREATE TABLE public.multilingual_usage_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  total_processed INTEGER NOT NULL DEFAULT 0,
  languages_used INTEGER NOT NULL DEFAULT 0,
  avg_emotional_score NUMERIC NOT NULL DEFAULT 0,
  most_used_language TEXT NOT NULL DEFAULT 'en',
  last_processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS) policies
ALTER TABLE public.multilingual_processing_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.multilingual_usage_analytics ENABLE ROW LEVEL SECURITY;

-- Create policies for multilingual_processing_history
CREATE POLICY "Users can view their own processing history" 
  ON public.multilingual_processing_history 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own processing history" 
  ON public.multilingual_processing_history 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own processing history" 
  ON public.multilingual_processing_history 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own processing history" 
  ON public.multilingual_processing_history 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for multilingual_usage_analytics
CREATE POLICY "Users can view their own usage analytics" 
  ON public.multilingual_usage_analytics 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own usage analytics" 
  ON public.multilingual_usage_analytics 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own usage analytics" 
  ON public.multilingual_usage_analytics 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own usage analytics" 
  ON public.multilingual_usage_analytics 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add triggers for updated_at timestamps
CREATE TRIGGER update_multilingual_processing_history_updated_at
  BEFORE UPDATE ON public.multilingual_processing_history
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_multilingual_usage_analytics_updated_at
  BEFORE UPDATE ON public.multilingual_usage_analytics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
