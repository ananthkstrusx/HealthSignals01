
-- Create biomarker reference ranges table
CREATE TABLE public.biomarker_reference_ranges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  biomarker_name text NOT NULL,
  min_value numeric,
  max_value numeric,
  unit text,
  gender text DEFAULT 'all', -- 'male', 'female', 'all'
  age_range_min integer,
  age_range_max integer,
  interpretation_normal text,
  interpretation_low text,
  interpretation_high text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.biomarker_reference_ranges ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated users
CREATE POLICY "Read biomarker reference ranges" ON public.biomarker_reference_ranges
  FOR SELECT USING (true);

-- Only super_user and org_admin can modify reference ranges
CREATE POLICY "Only admins can insert reference ranges" ON public.biomarker_reference_ranges
  FOR INSERT WITH CHECK (public.is_admin_user());

CREATE POLICY "Only admins can update reference ranges" ON public.biomarker_reference_ranges
  FOR UPDATE USING (public.is_admin_user());

CREATE POLICY "Only admins can delete reference ranges" ON public.biomarker_reference_ranges
  FOR DELETE USING (public.is_admin_user());

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_biomarker_reference_ranges_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_biomarker_reference_ranges
  BEFORE UPDATE ON public.biomarker_reference_ranges
  FOR EACH ROW
  EXECUTE FUNCTION public.update_biomarker_reference_ranges_updated_at();

-- Insert standard reference ranges
INSERT INTO public.biomarker_reference_ranges (biomarker_name, min_value, max_value, unit, interpretation_normal, interpretation_low, interpretation_high) VALUES
('heart_rate', 60, 100, 'bpm', 'Normal heart rate', 'Low heart rate (bradycardia)', 'High heart rate (tachycardia)'),
('systolic_bp', 90, 120, 'mmHg', 'Normal systolic blood pressure', 'Low systolic blood pressure', 'High systolic blood pressure'),
('diastolic_bp', 60, 80, 'mmHg', 'Normal diastolic blood pressure', 'Low diastolic blood pressure', 'High diastolic blood pressure'),
('oxygen_saturation', 95, 100, '%', 'Normal oxygen saturation', 'Low oxygen saturation', 'Normal oxygen saturation'),
('respiration_rate', 12, 20, '/min', 'Normal respiration rate', 'Low respiration rate', 'High respiration rate'),
('hemoglobin', 12.0, 16.0, 'g/dL', 'Normal hemoglobin', 'Low hemoglobin (anemia)', 'High hemoglobin'),
('hba1c', 4.0, 5.6, '%', 'Normal HbA1c', 'Low HbA1c', 'Elevated HbA1c (prediabetes/diabetes)'),
('total_cholesterol', 125, 200, 'mg/dL', 'Normal cholesterol', 'Low cholesterol', 'High cholesterol'),
('blood_glucose', 70, 99, 'mg/dL', 'Normal glucose', 'Low glucose (hypoglycemia)', 'High glucose (hyperglycemia)'),
('bilirubin', 0.2, 1.2, 'mg/dL', 'Normal bilirubin', 'Low bilirubin', 'High bilirubin');
