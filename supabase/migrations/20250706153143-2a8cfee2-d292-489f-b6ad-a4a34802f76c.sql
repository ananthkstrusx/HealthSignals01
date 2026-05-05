
-- Create table for AI service permissions
CREATE TABLE IF NOT EXISTS public.ai_service_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL,
  service_module TEXT NOT NULL,
  tab_permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(role, service_module)
);

-- Enable RLS
ALTER TABLE public.ai_service_permissions ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Super users and org admins can manage AI service permissions" 
ON public.ai_service_permissions 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

CREATE POLICY "All authenticated users can view AI service permissions" 
ON public.ai_service_permissions 
FOR SELECT 
TO authenticated
USING (true);

-- Insert default permissions for AI ECG module
INSERT INTO public.ai_service_permissions (role, service_module, tab_permissions, enabled) VALUES
-- Super users get all tabs
('super_user', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data", "enhanced-pipeline", "configuration"]'::jsonb, true),
-- All other roles get limited tabs
('patient', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true),
('physician', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true),
('nurse', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true),
('org_admin', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true),
('pa_admin', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true),
('trial_user', 'ai-ecg', '["image-upload", "live-feed", "agentic-ai", "real-data"]'::jsonb, true)
ON CONFLICT (role, service_module) DO UPDATE SET
  tab_permissions = EXCLUDED.tab_permissions,
  updated_at = now();

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_ai_service_permissions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ai_service_permissions_updated_at
  BEFORE UPDATE ON public.ai_service_permissions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_ai_service_permissions_updated_at();
