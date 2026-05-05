-- Idempotent creation of RLS policies for user_sidebar_preferences using correct catalog columns

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_sidebar_preferences' AND policyname = 'Users can view their own sidebar prefs'
  ) THEN
    CREATE POLICY "Users can view their own sidebar prefs"
      ON public.user_sidebar_preferences
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_sidebar_preferences' AND policyname = 'Users can insert their own sidebar prefs'
  ) THEN
    CREATE POLICY "Users can insert their own sidebar prefs"
      ON public.user_sidebar_preferences
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_sidebar_preferences' AND policyname = 'Users can update their own sidebar prefs'
  ) THEN
    CREATE POLICY "Users can update their own sidebar prefs"
      ON public.user_sidebar_preferences
      FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_sidebar_preferences' AND policyname = 'Users can delete their own sidebar prefs'
  ) THEN
    CREATE POLICY "Users can delete their own sidebar prefs"
      ON public.user_sidebar_preferences
      FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END
$$;