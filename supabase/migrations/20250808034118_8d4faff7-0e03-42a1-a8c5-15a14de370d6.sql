-- Ensure RLS and required policies exist for ai_cancer_llm_tuning_sessions (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'ai_cancer_llm_tuning_sessions'
  ) THEN
    RAISE NOTICE 'Table public.ai_cancer_llm_tuning_sessions not found, skipping policy setup.';
  ELSE
    -- Enable RLS (safe if already enabled)
    EXECUTE 'ALTER TABLE public.ai_cancer_llm_tuning_sessions ENABLE ROW LEVEL SECURITY';

    -- SELECT policy
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename = 'ai_cancer_llm_tuning_sessions' 
        AND policyname = 'LLM tuning select for allowed emails'
    ) THEN
      EXECUTE $$
        CREATE POLICY "LLM tuning select for allowed emails"
        ON public.ai_cancer_llm_tuning_sessions
        FOR SELECT
        USING (
          (auth.uid() = user_id)
          AND ((auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai','asubramanian@forecura.ai']))
        );
      $$;
    END IF;

    -- INSERT policy
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename = 'ai_cancer_llm_tuning_sessions' 
        AND policyname = 'LLM tuning insert for allowed emails'
    ) THEN
      EXECUTE $$
        CREATE POLICY "LLM tuning insert for allowed emails"
        ON public.ai_cancer_llm_tuning_sessions
        FOR INSERT
        WITH CHECK (
          (auth.uid() = user_id)
          AND ((auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai','asubramanian@forecura.ai']))
        );
      $$;
    END IF;

    -- UPDATE policy
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename = 'ai_cancer_llm_tuning_sessions' 
        AND policyname = 'LLM tuning update for allowed emails'
    ) THEN
      EXECUTE $$
        CREATE POLICY "LLM tuning update for allowed emails"
        ON public.ai_cancer_llm_tuning_sessions
        FOR UPDATE
        USING (
          (auth.uid() = user_id)
          AND ((auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai','asubramanian@forecura.ai']))
        );
      $$;
    END IF;

    -- DELETE policy
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE schemaname = 'public' 
        AND tablename = 'ai_cancer_llm_tuning_sessions' 
        AND policyname = 'LLM tuning delete for allowed emails'
    ) THEN
      EXECUTE $$
        CREATE POLICY "LLM tuning delete for allowed emails"
        ON public.ai_cancer_llm_tuning_sessions
        FOR DELETE
        USING (
          (auth.uid() = user_id)
          AND ((auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai','asubramanian@forecura.ai']))
        );
      $$;
    END IF;
  END IF;
END$$;