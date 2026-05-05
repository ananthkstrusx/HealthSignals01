
-- Enable RLS on the ai_biomarker_readings table
ALTER TABLE public.ai_biomarker_readings ENABLE ROW LEVEL SECURITY;

-- Patients: can read, insert, update, delete their own neuropsychiatric readings
CREATE POLICY "Patients can CRUD their own neuropsychiatric readings"
  ON public.ai_biomarker_readings
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Medical team (org_admin or super_user): can insert for ANY patient
CREATE POLICY "Medical team can insert readings for any patient"
  ON public.ai_biomarker_readings
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

-- Medical team (org_admin or super_user): can read all neuropsychiatric readings
CREATE POLICY "Medical team can view all readings"
  ON public.ai_biomarker_readings
  FOR SELECT
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );

-- Medical team (org_admin or super_user): can update/delete any record
CREATE POLICY "Medical team can update/delete any reading"
  ON public.ai_biomarker_readings
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );
CREATE POLICY "Medical team can delete any reading"
  ON public.ai_biomarker_readings
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('org_admin', 'super_user')
    )
  );
