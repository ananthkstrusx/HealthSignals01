
-- Create mood journal entries table
CREATE TABLE public.mood_journal_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  mood_rating INTEGER NOT NULL CHECK (mood_rating >= 1 AND mood_rating <= 10),
  energy_level INTEGER CHECK (energy_level >= 1 AND energy_level <= 10),
  stress_level INTEGER CHECK (stress_level >= 1 AND stress_level <= 10),
  anxiety_level INTEGER CHECK (anxiety_level >= 1 AND anxiety_level <= 10),
  journal_text TEXT,
  gratitude_notes TEXT,
  goals_completed TEXT[],
  passive_signals JSONB DEFAULT '{}',
  mood_triggers TEXT[],
  ai_insights JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create motivational content table
CREATE TABLE public.motivational_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type TEXT NOT NULL CHECK (content_type IN ('quote', 'reminder', 'reward', 'encouragement')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  trigger_conditions JSONB DEFAULT '{}',
  personalization_tags TEXT[],
  effectiveness_score NUMERIC DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user progress tracking table
CREATE TABLE public.user_progress_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  progress_type TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  current_value NUMERIC NOT NULL,
  previous_value NUMERIC,
  target_value NUMERIC,
  improvement_percentage NUMERIC,
  milestone_reached BOOLEAN DEFAULT false,
  progress_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create personalized motivational delivery table
CREATE TABLE public.personalized_motivational_delivery (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id UUID REFERENCES public.motivational_content(id),
  nudge_id UUID REFERENCES public.ai_nudges(id),
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('quote', 'reminder', 'reward', 'surprise')),
  content_title TEXT NOT NULL,
  content_text TEXT NOT NULL,
  trigger_reason TEXT NOT NULL,
  personalization_factors JSONB DEFAULT '{}',
  ml_confidence_score NUMERIC,
  delivered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_response TEXT CHECK (user_response IN ('positive', 'neutral', 'negative', 'ignored')),
  effectiveness_rating INTEGER CHECK (effectiveness_rating >= 1 AND effectiveness_rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.mood_journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motivational_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_progress_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personalized_motivational_delivery ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for mood_journal_entries
CREATE POLICY "Users can view their own mood journal entries" 
  ON public.mood_journal_entries 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mood journal entries" 
  ON public.mood_journal_entries 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mood journal entries" 
  ON public.mood_journal_entries 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create RLS policies for motivational_content (read-only for users)
CREATE POLICY "Users can view motivational content" 
  ON public.motivational_content 
  FOR SELECT 
  TO authenticated 
  USING (true);

-- Create RLS policies for user_progress_tracking
CREATE POLICY "Users can view their own progress tracking" 
  ON public.user_progress_tracking 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage progress tracking" 
  ON public.user_progress_tracking 
  FOR ALL 
  TO service_role 
  USING (true);

-- Create RLS policies for personalized_motivational_delivery
CREATE POLICY "Users can view their own motivational delivery" 
  ON public.personalized_motivational_delivery 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update response to their motivational delivery" 
  ON public.personalized_motivational_delivery 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage motivational delivery" 
  ON public.personalized_motivational_delivery 
  FOR ALL 
  TO service_role 
  USING (true);

-- Create update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_mood_journal_entries_updated_at 
  BEFORE UPDATE ON public.mood_journal_entries 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_motivational_content_updated_at 
  BEFORE UPDATE ON public.motivational_content 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_progress_tracking_updated_at 
  BEFORE UPDATE ON public.user_progress_tracking 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_personalized_motivational_delivery_updated_at 
  BEFORE UPDATE ON public.personalized_motivational_delivery 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample motivational content
INSERT INTO public.motivational_content (content_type, category, title, content, trigger_conditions, personalization_tags) VALUES
('quote', 'motivation', 'Daily Inspiration', 'Every small step you take today brings you closer to your goals. Keep going!', '{"mood_range": [1, 5], "trigger": "low_mood"}', '{"low_mood", "encouragement"}'),
('quote', 'achievement', 'Progress Celebration', 'You''re making incredible progress! Your dedication is truly inspiring.', '{"trigger": "goal_completed"}', '{"achievement", "progress"}'),
('reminder', 'health', 'Wellness Check', 'Remember to take a moment today to check in with yourself. Your mental health matters.', '{"trigger": "missed_journal"}', '{"wellness", "self_care"}'),
('reward', 'milestone', 'Achievement Unlocked', 'Congratulations! You''ve reached an important milestone. Treat yourself to something special today.', '{"trigger": "milestone_reached"}', '{"celebration", "reward"}'),
('encouragement', 'support', 'Tough Day Support', 'It''s okay to have difficult days. What matters is that you''re here, trying, and taking care of yourself.', '{"mood_range": [1, 3], "stress_level": [7, 10]}', '{"support", "difficult_days"}');
