-- Create function to log training initiation events
CREATE OR REPLACE FUNCTION public.log_training_initiation(
  p_table_name text,
  p_record_id uuid,
  p_extra jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ai_training_logs (
    training_type,
    status,
    trigger_table,
    trigger_record_id,
    batch_size,
    metadata
  ) VALUES (
    'ml_biomarker',
    'initiated',
    p_table_name,
    p_record_id,
    1,
    p_extra
  );
END;
$$;

-- Trigger function for synthetic_biomarker_training_data
CREATE OR REPLACE FUNCTION public.trigger_log_synthetic_biomarker_training()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_training_initiation(
    'synthetic_biomarker_training_data',
    NEW.id,
    jsonb_build_object(
      'data_type', 'synthetic',
      'user_id', NEW.user_id,
      'has_vitals', (NEW.synthetic_vitals IS NOT NULL),
      'has_biomarkers', (NEW.synthetic_biomarkers IS NOT NULL),
      'ethnicity', NEW.ethnicity,
      'fitzpatrick', NEW.fitzpatrick_type
    )
  );
  RETURN NEW;
END;
$$;

-- Trigger function for ai_biomarker_readings
CREATE OR REPLACE FUNCTION public.trigger_log_ai_biomarker_reading()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_training_initiation(
    'ai_biomarker_readings',
    NEW.id,
    jsonb_build_object(
      'user_id', NEW.user_id,
      'scan_type', NEW.scan_type,
      'confidence_score', NEW.confidence_score
    )
  );
  RETURN NEW;
END;
$$;

-- Trigger function for advanced_biomarkers_readings
CREATE OR REPLACE FUNCTION public.trigger_log_advanced_biomarker_reading()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_training_initiation(
    'advanced_biomarkers_readings',
    NEW.id,
    jsonb_build_object(
      'user_id', NEW.user_id,
      'stpi_score', NEW.stpi_score,
      'confidence_score', NEW.confidence_score
    )
  );
  RETURN NEW;
END;
$$;

-- Trigger function for aibvm_comprehensive_biomarkers
CREATE OR REPLACE FUNCTION public.trigger_log_aibvm_biomarker()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.log_training_initiation(
    'aibvm_comprehensive_biomarkers',
    NEW.id,
    jsonb_build_object(
      'user_id', NEW.user_id,
      'scan_type', NEW.scan_type,
      'has_biomarkers', (NEW.biomarkers IS NOT NULL)
    )
  );
  RETURN NEW;
END;
$$;

-- Attach triggers to tables
DROP TRIGGER IF EXISTS log_synthetic_biomarker_training ON public.synthetic_biomarker_training_data;
CREATE TRIGGER log_synthetic_biomarker_training
  AFTER INSERT ON public.synthetic_biomarker_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_log_synthetic_biomarker_training();

DROP TRIGGER IF EXISTS log_ai_biomarker_reading ON public.ai_biomarker_readings;
CREATE TRIGGER log_ai_biomarker_reading
  AFTER INSERT ON public.ai_biomarker_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_log_ai_biomarker_reading();

DROP TRIGGER IF EXISTS log_advanced_biomarker_reading ON public.advanced_biomarkers_readings;
CREATE TRIGGER log_advanced_biomarker_reading
  AFTER INSERT ON public.advanced_biomarkers_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_log_advanced_biomarker_reading();

DROP TRIGGER IF EXISTS log_aibvm_biomarker ON public.aibvm_comprehensive_biomarkers;
CREATE TRIGGER log_aibvm_biomarker
  AFTER INSERT ON public.aibvm_comprehensive_biomarkers
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_log_aibvm_biomarker();

-- Backfill recent synthetic training data (last 10 records for immediate visibility)
INSERT INTO public.ai_training_logs (
  training_type,
  status,
  trigger_table,
  trigger_record_id,
  batch_size,
  metadata
)
SELECT 
  'ml_biomarker',
  'initiated',
  'synthetic_biomarker_training_data',
  id,
  1,
  jsonb_build_object(
    'user_id', user_id,
    'data_type', 'synthetic',
    'backfilled', true,
    'has_vitals', (synthetic_vitals IS NOT NULL),
    'has_biomarkers', (synthetic_biomarkers IS NOT NULL),
    'ethnicity', ethnicity,
    'fitzpatrick', fitzpatrick_type
  )
FROM public.synthetic_biomarker_training_data
ORDER BY created_at DESC
LIMIT 10
ON CONFLICT DO NOTHING;