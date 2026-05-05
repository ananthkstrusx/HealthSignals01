
-- Create table for RPM/CCM referrals
CREATE TABLE public.rpm_ccm_referrals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  referral_source TEXT NOT NULL DEFAULT 'Forecura',
  raw_referral_text TEXT,
  parsed_data JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for LangGraph workflow executions
CREATE TABLE public.langgraph_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referral_id UUID REFERENCES public.rpm_ccm_referrals(id),
  workflow_name TEXT NOT NULL,
  current_node TEXT NOT NULL DEFAULT 'ReferralParserNode',
  nodes_completed JSONB NOT NULL DEFAULT '[]',
  workflow_data JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'running',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for care plans
CREATE TABLE public.care_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES auth.users NOT NULL,
  referral_id UUID REFERENCES public.rpm_ccm_referrals(id),
  care_plan_type TEXT NOT NULL,
  diagnosis_codes JSONB NOT NULL DEFAULT '[]',
  goals JSONB NOT NULL DEFAULT '[]',
  templates JSONB NOT NULL DEFAULT '{}',
  thoroughcare_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for device provisioning
CREATE TABLE public.device_provisions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES auth.users NOT NULL,
  care_plan_id UUID REFERENCES public.care_plans(id),
  devices JSONB NOT NULL DEFAULT '[]',
  vendor TEXT,
  shipping_address JSONB,
  provision_status TEXT NOT NULL DEFAULT 'pending',
  tracking_info JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for billing preparation
CREATE TABLE public.billing_prep (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES auth.users NOT NULL,
  care_plan_id UUID REFERENCES public.care_plans(id),
  cpt_codes JSONB NOT NULL DEFAULT '[]',
  time_logs JSONB NOT NULL DEFAULT '{}',
  billing_month TEXT,
  amount_billable DECIMAL(10,2),
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for audit trails
CREATE TABLE public.integration_audit_trails (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  referral_id UUID REFERENCES public.rpm_ccm_referrals(id),
  event_name TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}',
  actors JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ThoroughCare API integrations
CREATE TABLE public.thoroughcare_integrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  api_endpoint TEXT NOT NULL,
  api_token TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'active',
  last_sync_at TIMESTAMP WITH TIME ZONE,
  configuration JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.rpm_ccm_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.langgraph_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_provisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_prep ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_audit_trails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thoroughcare_integrations ENABLE ROW LEVEL SECURITY;

-- RLS policies for referrals
CREATE POLICY "Users can view their own referrals" ON public.rpm_ccm_referrals
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own referrals" ON public.rpm_ccm_referrals
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own referrals" ON public.rpm_ccm_referrals
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS policies for workflows
CREATE POLICY "Users can view workflows for their referrals" ON public.langgraph_workflows
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.rpm_ccm_referrals 
    WHERE id = langgraph_workflows.referral_id AND user_id = auth.uid()
  ));
CREATE POLICY "System can manage workflows" ON public.langgraph_workflows
  FOR ALL USING (true) WITH CHECK (true);

-- RLS policies for care plans
CREATE POLICY "Patients can view their own care plans" ON public.care_plans
  FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "System can manage care plans" ON public.care_plans
  FOR ALL USING (true) WITH CHECK (true);

-- RLS policies for device provisions
CREATE POLICY "Patients can view their device provisions" ON public.device_provisions
  FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "System can manage device provisions" ON public.device_provisions
  FOR ALL USING (true) WITH CHECK (true);

-- RLS policies for billing prep
CREATE POLICY "Patients can view their billing prep" ON public.billing_prep
  FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "System can manage billing prep" ON public.billing_prep
  FOR ALL USING (true) WITH CHECK (true);

-- RLS policies for audit trails
CREATE POLICY "Users can view audit trails for their referrals" ON public.integration_audit_trails
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.rpm_ccm_referrals 
    WHERE id = integration_audit_trails.referral_id AND user_id = auth.uid()
  ));
CREATE POLICY "System can create audit trails" ON public.integration_audit_trails
  FOR INSERT WITH CHECK (true);

-- RLS policies for ThoroughCare integrations
CREATE POLICY "Users can manage their own integrations" ON public.thoroughcare_integrations
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Add triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_rpm_ccm_referrals_updated_at BEFORE UPDATE ON public.rpm_ccm_referrals FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_langgraph_workflows_updated_at BEFORE UPDATE ON public.langgraph_workflows FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_care_plans_updated_at BEFORE UPDATE ON public.care_plans FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_device_provisions_updated_at BEFORE UPDATE ON public.device_provisions FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_billing_prep_updated_at BEFORE UPDATE ON public.billing_prep FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_thoroughcare_integrations_updated_at BEFORE UPDATE ON public.thoroughcare_integrations FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
