-- Fix security warnings: Set proper search_path for functions created in previous migration

-- Fix the trigger_ai_training function
CREATE OR REPLACE FUNCTION public.trigger_ai_training()
RETURNS TRIGGER AS $$
DECLARE
  table_name TEXT;
BEGIN
  table_name := TG_TABLE_NAME;
  
  -- Trigger ML training for biomarker data
  PERFORM net.http_post(
    url := 'https://zoqyxfvwyxeufqeiltad.supabase.co/functions/v1/ai-biomarker-training',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.settings.service_role_key', true) || '"}',
    body := json_build_object(
      'table_name', table_name,
      'record', row_to_json(NEW)
    )::text
  );
  
  -- Trigger LLM fine-tuning for comprehensive data
  IF table_name IN ('advanced_biomarkers_readings', 'aibvm_comprehensive_biomarkers') THEN
    PERFORM net.http_post(
      url := 'https://zoqyxfvwyxeufqeiltad.supabase.co/functions/v1/llm-fine-tuning',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.settings.service_role_key', true) || '"}',
      body := json_build_object(
        'table_name', table_name,
        'record', row_to_json(NEW)
      )::text
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Fix the update_updated_at_column function (if it doesn't already have proper search_path)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;