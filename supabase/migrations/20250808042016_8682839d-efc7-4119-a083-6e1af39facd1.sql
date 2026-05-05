-- AI Cognitive Module - Core DB structures and policies
-- Safe-guards: Use IF NOT EXISTS and IF NOT EXISTS columns to avoid conflicts

-- 1) Cognitive assessment sessions (aligns with existing trigger function name)
CREATE TABLE IF NOT EXISTS public.user_assessment_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  assessment_type text NOT NULL,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','cancelled','error')),
  language text DEFAULT 'en',
  modality jsonb NOT NULL DEFAULT '{}'::jsonb, -- { audio: true, video: true, gaze: true }
  demographics jsonb NOT NULL DEFAULT '{}'::jsonb, -- { age, education, language }
  device_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_assessment_sessions ENABLE ROW LEVEL SECURITY;

-- Policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_assessment_sessions' AND policyname = 'Users can create their own sessions'
  ) THEN
    CREATE POLICY "Users can create their own sessions"
      ON public.user_assessment_sessions FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_assessment_sessions' AND policyname = 'Users can update their own sessions'
  ) THEN
    CREATE POLICY "Users can update their own sessions"
      ON public.user_assessment_sessions FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'user_assessment_sessions' AND policyname = 'Users can view their own sessions'
  ) THEN
    CREATE POLICY "Users can view their own sessions"
      ON public.user_assessment_sessions FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Trigger to maintain updated_at (use existing utility if present)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_user_assessment_sessions_updated_at'
  ) THEN
    CREATE TRIGGER trigger_user_assessment_sessions_updated_at
    BEFORE UPDATE ON public.user_assessment_sessions
    FOR EACH ROW EXECUTE FUNCTION public.update_user_assessment_sessions_updated_at();
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_assessment_sessions_user_created 
  ON public.user_assessment_sessions (user_id, created_at DESC);


-- 2) Fine-grained assessment events (reaction time, accuracy, per-question logs)
CREATE TABLE IF NOT EXISTS public.cognitive_assessment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  question_id text,
  module text CHECK (module IN ('memory','attention','executive','language','visuospatial','processing_speed')),
  event_type text NOT NULL CHECK (event_type IN ('question_presented','response','timeout','stimulus')),
  response_value jsonb DEFAULT '{}'::jsonb,
  correct boolean,
  reaction_time_ms integer,
  accuracy numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cognitive_assessment_events ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'cognitive_assessment_events' AND policyname = 'Users can create their own assessment events'
  ) THEN
    CREATE POLICY "Users can create their own assessment events"
      ON public.cognitive_assessment_events FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'cognitive_assessment_events' AND policyname = 'Users can view their own assessment events'
  ) THEN
    CREATE POLICY "Users can view their own assessment events"
      ON public.cognitive_assessment_events FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cognitive_events_session 
  ON public.cognitive_assessment_events (session_id);
CREATE INDEX IF NOT EXISTS idx_cognitive_events_user_created 
  ON public.cognitive_assessment_events (user_id, created_at DESC);


-- 3) Alerts for rapid decline / low scores
CREATE TABLE IF NOT EXISTS public.ai_cognitive_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_id uuid,
  assessment_id uuid,
  alert_type text NOT NULL CHECK (alert_type IN ('rapid_decline','low_score','high_risk')),
  severity text NOT NULL CHECK (severity IN ('low','moderate','high')),
  message text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_cognitive_alerts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'ai_cognitive_alerts' AND policyname = 'Users can create their own cognitive alerts'
  ) THEN
    CREATE POLICY "Users can create their own cognitive alerts"
      ON public.ai_cognitive_alerts FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'ai_cognitive_alerts' AND policyname = 'Users can update their own cognitive alerts'
  ) THEN
    CREATE POLICY "Users can update their own cognitive alerts"
      ON public.ai_cognitive_alerts FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'ai_cognitive_alerts' AND policyname = 'Users can view their own cognitive alerts'
  ) THEN
    CREATE POLICY "Users can view their own cognitive alerts"
      ON public.ai_cognitive_alerts FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_ai_cognitive_alerts_updated_at'
  ) THEN
    CREATE TRIGGER trigger_ai_cognitive_alerts_updated_at
    BEFORE UPDATE ON public.ai_cognitive_alerts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ai_cognitive_alerts_user_created 
  ON public.ai_cognitive_alerts (user_id, created_at DESC);


-- 4) Enhance existing ai_cognitive_assessments with CPI and Decline Velocity tracking (safe adds)
ALTER TABLE public.ai_cognitive_assessments
  ADD COLUMN IF NOT EXISTS cpi numeric,
  ADD COLUMN IF NOT EXISTS decline_velocity numeric,
  ADD COLUMN IF NOT EXISTS risk_level text CHECK (risk_level IN ('low','moderate','high')),
  ADD COLUMN IF NOT EXISTS baseline_adjusted boolean NOT NULL DEFAULT false;

-- Optional helpful indexes
CREATE INDEX IF NOT EXISTS idx_ai_cognitive_assessments_user_created 
  ON public.ai_cognitive_assessments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_cognitive_assessments_risk 
  ON public.ai_cognitive_assessments (risk_level);
