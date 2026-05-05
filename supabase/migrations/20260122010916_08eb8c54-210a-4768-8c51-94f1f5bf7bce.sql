-- Simpler RLS - authenticated users can insert/update (role check done in app layer)
DROP POLICY IF EXISTS "Healthcare providers can insert validations" ON public.forecast_physician_validations;
DROP POLICY IF EXISTS "Healthcare providers can update validations" ON public.forecast_physician_validations;

CREATE POLICY "Authenticated users can insert validations"
  ON public.forecast_physician_validations
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their validations"
  ON public.forecast_physician_validations
  FOR UPDATE
  USING (auth.uid() IS NOT NULL AND validated_by = auth.uid());