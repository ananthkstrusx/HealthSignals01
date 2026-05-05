
-- Create medical_thresholds table for storing custom patient thresholds
CREATE TABLE public.medical_thresholds (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  parameter_type text NOT NULL, -- 'vital' or 'biomarker'
  parameter_name text NOT NULL,
  min_value numeric,
  max_value numeric,
  unit text,
  age_range_min integer,
  age_range_max integer,
  gender text CHECK (gender IN ('male', 'female', 'other')),
  diagnosis_codes text[],
  notes text,
  created_by uuid REFERENCES auth.users(id) NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamp with time zone,
  approval_status text NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  is_active boolean NOT NULL DEFAULT false
);

-- Enable RLS
ALTER TABLE public.medical_thresholds ENABLE ROW LEVEL SECURITY;

-- Policies for medical_thresholds
CREATE POLICY "Healthcare providers can create thresholds" ON public.medical_thresholds
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );

CREATE POLICY "Healthcare providers can view all thresholds" ON public.medical_thresholds
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );

CREATE POLICY "Patients can view their own approved thresholds" ON public.medical_thresholds
  FOR SELECT USING (
    user_id = auth.uid() AND approval_status = 'approved' AND is_active = true
  );

CREATE POLICY "Healthcare providers can update thresholds" ON public.medical_thresholds
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );

CREATE POLICY "Healthcare providers can delete thresholds" ON public.medical_thresholds
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_medical_thresholds_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_medical_thresholds
  BEFORE UPDATE ON public.medical_thresholds
  FOR EACH ROW
  EXECUTE FUNCTION update_medical_thresholds_updated_at();

-- Create threshold_alerts table for tracking when thresholds are exceeded
CREATE TABLE public.threshold_alerts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  threshold_id uuid REFERENCES public.medical_thresholds(id) ON DELETE CASCADE NOT NULL,
  parameter_name text NOT NULL,
  measured_value numeric NOT NULL,
  threshold_min numeric,
  threshold_max numeric,
  alert_type text NOT NULL CHECK (alert_type IN ('below_min', 'above_max')),
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  acknowledged_by uuid REFERENCES auth.users(id),
  acknowledged_at timestamp with time zone,
  resolved_at timestamp with time zone
);

-- Enable RLS for threshold_alerts
ALTER TABLE public.threshold_alerts ENABLE ROW LEVEL SECURITY;

-- Policies for threshold_alerts
CREATE POLICY "Healthcare providers can view all alerts" ON public.threshold_alerts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );

CREATE POLICY "Patients can view their own alerts" ON public.threshold_alerts
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Healthcare providers can manage alerts" ON public.threshold_alerts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('physician', 'nurse', 'pa_admin', 'super_user', 'org_admin')
    )
  );
