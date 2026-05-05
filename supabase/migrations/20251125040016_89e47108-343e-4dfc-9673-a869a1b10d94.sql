-- Fix senior_health_updates RLS policies and foreign key constraints
-- Allow healthcare providers to send alerts and health updates

-- 1. Drop foreign key constraint on senior_id if it exists (seniors are not auth users)
ALTER TABLE public.senior_health_updates
DROP CONSTRAINT IF EXISTS senior_health_updates_senior_id_fkey;

-- 2. Drop existing RLS policies
DROP POLICY IF EXISTS "Users can view their own health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Users can insert their own health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Users can update their own health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Healthcare providers can view health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Healthcare providers can insert health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Healthcare providers can update health updates" ON public.senior_health_updates;
DROP POLICY IF EXISTS "Healthcare providers can delete health updates" ON public.senior_health_updates;

-- 3. Create comprehensive RLS policies for healthcare providers

-- Allow healthcare providers to INSERT health updates for any senior
CREATE POLICY "Healthcare providers can insert health updates"
ON public.senior_health_updates
FOR INSERT
TO authenticated
WITH CHECK (
  public.can_prescribe_medications(auth.uid()) OR 
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = senior_health_updates.senior_id
    AND senior_care_team.care_provider_id = auth.uid()
    AND senior_care_team.can_view_health_data = true
  )
);

-- Allow seniors and healthcare providers to SELECT health updates
CREATE POLICY "View health updates"
ON public.senior_health_updates
FOR SELECT
TO authenticated
USING (
  auth.uid() = senior_id OR
  public.can_prescribe_medications(auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = senior_health_updates.senior_id
    AND senior_care_team.care_provider_id = auth.uid()
  )
);

-- Allow healthcare providers to UPDATE health updates
CREATE POLICY "Healthcare providers can update health updates"
ON public.senior_health_updates
FOR UPDATE
TO authenticated
USING (
  public.can_prescribe_medications(auth.uid()) OR
  EXISTS (
    SELECT 1 FROM public.senior_care_team
    WHERE senior_care_team.senior_id = senior_health_updates.senior_id
    AND senior_care_team.care_provider_id = auth.uid()
    AND senior_care_team.can_view_health_data = true
  )
);

-- Allow healthcare providers to DELETE health updates
CREATE POLICY "Healthcare providers can delete health updates"
ON public.senior_health_updates
FOR DELETE
TO authenticated
USING (
  public.can_prescribe_medications(auth.uid())
);