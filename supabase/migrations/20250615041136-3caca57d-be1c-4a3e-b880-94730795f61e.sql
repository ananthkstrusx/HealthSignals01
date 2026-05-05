
-- 1. Create lab_calibration table
CREATE TABLE public.lab_calibration (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  hemoglobin numeric,
  hba1c numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 2. Enable Row Level Security
ALTER TABLE public.lab_calibration ENABLE ROW LEVEL SECURITY;

-- 3. Only allow users to access their own calibration data
CREATE POLICY "Users can view their lab calibration" ON public.lab_calibration
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their lab calibration" ON public.lab_calibration
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their lab calibration" ON public.lab_calibration
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their lab calibration" ON public.lab_calibration
  FOR DELETE USING (auth.uid() = user_id);
