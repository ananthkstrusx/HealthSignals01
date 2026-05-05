-- Enable realtime replication and publication for circadian tables
ALTER TABLE public.rhythm_alignment_scores REPLICA IDENTITY FULL;
ALTER TABLE public.circadian_signature_vectors REPLICA IDENTITY FULL;
ALTER TABLE public.circadian_rhythm_sessions REPLICA IDENTITY FULL;

-- Add tables to supabase_realtime publication if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'rhythm_alignment_scores'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.rhythm_alignment_scores';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'circadian_signature_vectors'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.circadian_signature_vectors';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'circadian_rhythm_sessions'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.circadian_rhythm_sessions';
  END IF;
END
$$;