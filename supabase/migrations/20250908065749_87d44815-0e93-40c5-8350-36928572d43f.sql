-- SECURITY FIX: Phase 2 - Fix remaining function search paths
-- Fix all remaining SECURITY DEFINER functions without proper search_path

-- Update functions with mutable search paths
CREATE OR REPLACE FUNCTION public.update_asd_sessions_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_and_expire_consents()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  UPDATE public.patient_consents
  SET status = 'expired'
  WHERE valid_until < now() AND status = 'active';
  
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_encounter_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.encounter_history (
      encounter_id, user_id, provider_name, encounter_type, encounter_date,
      location, reason, summary, source, change_type
    ) VALUES (
      NEW.id, NEW.user_id, NEW.provider_name, NEW.encounter_type, NEW.encounter_date,
      NEW.location, NEW.reason, NEW.summary, NEW.source, 'INSERT'
    );
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.encounter_history (
      encounter_id, user_id, provider_name, encounter_type, encounter_date,
      location, reason, summary, source, change_type
    ) VALUES (
      NEW.id, NEW.user_id, NEW.provider_name, NEW.encounter_type, NEW.encounter_date,
      NEW.location, NEW.reason, NEW.summary, NEW.source, 'UPDATE'
    );
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.encounter_history (
      encounter_id, user_id, provider_name, encounter_type, encounter_date,
      location, reason, summary, source, change_type
    ) VALUES (
      OLD.id, OLD.user_id, OLD.provider_name, OLD.encounter_type, OLD.encounter_date,
      OLD.location, OLD.reason, OLD.summary, OLD.source, 'DELETE'
    );
  END IF;
  RETURN NULL;
END;
$$;

-- Create rate limiting table for distributed rate limiting
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  reset_time TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(key)
);

-- Enable RLS on rate limits table
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Only system functions can manage rate limits
CREATE POLICY "System only rate limits"
ON public.rate_limits
FOR ALL USING (false); -- No direct access

-- Create secure rate limiting function
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_limit INTEGER DEFAULT 100,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
DECLARE
  current_count INTEGER;
  reset_time TIMESTAMP WITH TIME ZONE;
BEGIN
  reset_time := now() + (p_window_seconds || ' seconds')::interval;
  
  -- Try to insert or update
  INSERT INTO public.rate_limits (key, count, reset_time)
  VALUES (p_key, 1, reset_time)
  ON CONFLICT (key) DO UPDATE SET
    count = CASE 
      WHEN rate_limits.reset_time < now() THEN 1
      ELSE rate_limits.count + 1
    END,
    reset_time = CASE
      WHEN rate_limits.reset_time < now() THEN reset_time
      ELSE rate_limits.reset_time
    END,
    updated_at = now()
  RETURNING count INTO current_count;
  
  -- Return true if rate limited (over limit)
  RETURN current_count > p_limit;
END;
$$;