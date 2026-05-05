
-- Create table for storing sentiment and emotion analyses
CREATE TABLE public.sentiment_emotion_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  input_type TEXT NOT NULL CHECK (input_type IN ('text', 'voice')),
  sentiment_label TEXT NOT NULL,
  sentiment_score NUMERIC NOT NULL,
  sentiment_confidence NUMERIC NOT NULL,
  emotions JSONB NOT NULL DEFAULT '[]'::jsonb,
  analysis_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS)
ALTER TABLE public.sentiment_emotion_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for sentiment_emotion_analyses
CREATE POLICY "Users can view their own analyses" 
  ON public.sentiment_emotion_analyses 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own analyses" 
  ON public.sentiment_emotion_analyses 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own analyses" 
  ON public.sentiment_emotion_analyses 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analyses" 
  ON public.sentiment_emotion_analyses 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_sentiment_emotion_analyses_user_id ON public.sentiment_emotion_analyses(user_id);
CREATE INDEX idx_sentiment_emotion_analyses_date ON public.sentiment_emotion_analyses(analysis_date DESC);
CREATE INDEX idx_sentiment_emotion_analyses_input_type ON public.sentiment_emotion_analyses(input_type);

-- Add trigger for updated_at timestamp
CREATE TRIGGER update_sentiment_emotion_analyses_updated_at
  BEFORE UPDATE ON public.sentiment_emotion_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
