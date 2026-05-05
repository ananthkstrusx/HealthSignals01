-- Add detailed BP interpretation guidelines as a reference table
CREATE TABLE IF NOT EXISTS bp_severity_guidelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  severity_level TEXT NOT NULL UNIQUE,
  systolic_min INTEGER,
  systolic_max INTEGER,
  diastolic_min INTEGER,
  diastolic_max INTEGER,
  label TEXT NOT NULL,
  action_required TEXT NOT NULL,
  is_critical BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Insert severity guidelines
INSERT INTO bp_severity_guidelines (severity_level, systolic_min, systolic_max, diastolic_min, diastolic_max, label, action_required, is_critical)
VALUES
  ('normal', NULL, 120, NULL, 80, 'Normal Blood Pressure', 'Maintain healthy lifestyle with regular exercise and balanced diet', false),
  ('elevated', 120, 129, NULL, 79, 'Elevated Blood Pressure', 'Implement lifestyle modifications: reduce sodium, increase physical activity, maintain healthy weight', false),
  ('stage1', 130, 139, 80, 89, 'Stage 1 Hypertension', 'Lifestyle changes recommended. Monitor regularly. Consider medication if cardiovascular risk is high.', false),
  ('stage2', 140, 179, 90, 119, 'Stage 2 Hypertension', 'Consult physician. Medication typically required along with lifestyle changes.', false),
  ('urgency', 180, 220, 120, 140, 'Hypertensive Crisis (Urgency)', 'Seek emergency care within 1-2 hours. Risk of complications without immediate intervention.', true),
  ('emergency', 221, NULL, 141, NULL, 'Hypertensive Emergency', 'CALL 911 IMMEDIATELY. Risk of organ damage including stroke, heart attack, or kidney failure.', true)
ON CONFLICT (severity_level) DO NOTHING;

-- Enable RLS
ALTER TABLE bp_severity_guidelines ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access
CREATE POLICY "BP severity guidelines are viewable by everyone"
ON bp_severity_guidelines FOR SELECT
USING (true);

-- Add comment for documentation
COMMENT ON TABLE bp_severity_guidelines IS 'Blood pressure severity guidelines per ACC/AHA standards for hypertension classification and emergency detection';