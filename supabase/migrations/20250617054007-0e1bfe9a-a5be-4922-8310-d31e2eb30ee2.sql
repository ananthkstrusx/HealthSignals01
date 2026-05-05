
-- Create table for daily mood check-ins
CREATE TABLE public.daily_mood_checkins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  mood_score INTEGER NOT NULL CHECK (mood_score >= 1 AND mood_score <= 10),
  energy_level INTEGER CHECK (energy_level >= 1 AND energy_level <= 10),
  stress_level INTEGER CHECK (stress_level >= 1 AND stress_level <= 10),
  sleep_quality INTEGER CHECK (sleep_quality >= 1 AND sleep_quality <= 10),
  mood_tags JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create table for daily events that affect mood
CREATE TABLE public.daily_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  event_type TEXT NOT NULL,
  event_title TEXT NOT NULL,
  event_description TEXT,
  impact_on_mood INTEGER CHECK (impact_on_mood >= -5 AND impact_on_mood <= 5),
  event_tags JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for user interaction patterns
CREATE TABLE public.user_interaction_patterns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  session_duration_minutes INTEGER,
  pages_visited JSONB DEFAULT '[]'::jsonb,
  features_used JSONB DEFAULT '[]'::jsonb,
  interaction_frequency INTEGER DEFAULT 0,
  mood_related_searches TEXT[],
  time_of_day_most_active TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Create table for mood predictions and trajectories
CREATE TABLE public.mood_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prediction_date DATE NOT NULL,
  predicted_mood_score NUMERIC NOT NULL,
  confidence_level NUMERIC NOT NULL CHECK (confidence_level >= 0 AND confidence_level <= 1),
  contributing_factors JSONB DEFAULT '{}'::jsonb,
  prediction_model TEXT DEFAULT 'pattern_analysis',
  trend_direction TEXT CHECK (trend_direction IN ('improving', 'stable', 'declining', 'unknown')),
  risk_indicators JSONB DEFAULT '[]'::jsonb,
  recommendations JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS) for all tables
ALTER TABLE public.daily_mood_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interaction_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mood_predictions ENABLE ROW LEVEL SECURITY;

-- Create policies for daily_mood_checkins
CREATE POLICY "Users can view their own mood checkins" 
  ON public.daily_mood_checkins 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mood checkins" 
  ON public.daily_mood_checkins 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mood checkins" 
  ON public.daily_mood_checkins 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own mood checkins" 
  ON public.daily_mood_checkins 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for daily_events
CREATE POLICY "Users can view their own daily events" 
  ON public.daily_events 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own daily events" 
  ON public.daily_events 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own daily events" 
  ON public.daily_events 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own daily events" 
  ON public.daily_events 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for user_interaction_patterns
CREATE POLICY "Users can view their own interaction patterns" 
  ON public.user_interaction_patterns 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own interaction patterns" 
  ON public.user_interaction_patterns 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own interaction patterns" 
  ON public.user_interaction_patterns 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policies for mood_predictions
CREATE POLICY "Users can view their own mood predictions" 
  ON public.mood_predictions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mood predictions" 
  ON public.mood_predictions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mood predictions" 
  ON public.mood_predictions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_daily_mood_checkins_user_date ON public.daily_mood_checkins(user_id, date DESC);
CREATE INDEX idx_daily_events_user_date ON public.daily_events(user_id, date DESC);
CREATE INDEX idx_user_interaction_patterns_user_date ON public.user_interaction_patterns(user_id, date DESC);
CREATE INDEX idx_mood_predictions_user_date ON public.mood_predictions(user_id, prediction_date DESC);
CREATE INDEX idx_mood_predictions_confidence ON public.mood_predictions(confidence_level DESC);

-- Add triggers for updated_at timestamps
CREATE TRIGGER update_daily_mood_checkins_updated_at
  BEFORE UPDATE ON public.daily_mood_checkins
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_daily_events_updated_at
  BEFORE UPDATE ON public.daily_events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_interaction_patterns_updated_at
  BEFORE UPDATE ON public.user_interaction_patterns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_mood_predictions_updated_at
  BEFORE UPDATE ON public.mood_predictions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
