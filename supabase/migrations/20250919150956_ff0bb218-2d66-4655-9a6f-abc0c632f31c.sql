-- Create AI training logs table
CREATE TABLE public.ai_training_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  training_type TEXT NOT NULL CHECK (training_type IN ('ml_biomarker', 'llm_fine_tuning')),
  trigger_table TEXT NOT NULL,
  trigger_record_id UUID NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('initiated', 'in_progress', 'completed', 'failed')),
  batch_size INTEGER DEFAULT 0,
  metrics JSONB,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on ai_training_logs
ALTER TABLE public.ai_training_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for viewing training logs (public read for monitoring)
CREATE POLICY "Training logs are viewable by everyone" 
ON public.ai_training_logs 
FOR SELECT 
USING (true);

-- Create policy for inserting training logs (system only)
CREATE POLICY "System can insert training logs" 
ON public.ai_training_logs 
FOR INSERT 
WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_ai_training_logs_type_status ON public.ai_training_logs(training_type, status);
CREATE INDEX idx_ai_training_logs_trigger_table ON public.ai_training_logs(trigger_table);
CREATE INDEX idx_ai_training_logs_created_at ON public.ai_training_logs(created_at);

-- Create function to trigger AI training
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for real-time AI training on biomarker tables
CREATE TRIGGER trigger_ai_training_ai_biomarker_readings
  AFTER INSERT ON public.ai_biomarker_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_ai_training();

CREATE TRIGGER trigger_ai_training_advanced_biomarkers_readings
  AFTER INSERT ON public.advanced_biomarkers_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_ai_training();

CREATE TRIGGER trigger_ai_training_aibvm_comprehensive_biomarkers
  AFTER INSERT ON public.aibvm_comprehensive_biomarkers
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_ai_training();

-- Enable real-time subscriptions for biomarker tables
ALTER TABLE public.ai_biomarker_readings REPLICA IDENTITY FULL;
ALTER TABLE public.advanced_biomarkers_readings REPLICA IDENTITY FULL;
ALTER TABLE public.aibvm_comprehensive_biomarkers REPLICA IDENTITY FULL;
ALTER TABLE public.ai_training_logs REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_biomarker_readings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.advanced_biomarkers_readings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.aibvm_comprehensive_biomarkers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_training_logs;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates on training logs
CREATE TRIGGER update_ai_training_logs_updated_at
  BEFORE UPDATE ON public.ai_training_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();