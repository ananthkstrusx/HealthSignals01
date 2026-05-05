
-- Fix screening_alerts RLS: replace permissive policies with owner-scoped + medical staff access

DROP POLICY IF EXISTS "Authenticated users can read screening_alerts" ON screening_alerts;
DROP POLICY IF EXISTS "Authenticated users can insert screening_alerts" ON screening_alerts;
DROP POLICY IF EXISTS "Authenticated users can update screening_alerts" ON screening_alerts;

-- Owner can read own alerts
CREATE POLICY "Users can view own screening_alerts"
  ON screening_alerts FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_medical_staff_secure(auth.uid()));

-- Only owner can insert alerts for themselves
CREATE POLICY "Users can insert own screening_alerts"
  ON screening_alerts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Owner or medical staff can update alerts
CREATE POLICY "Users can update own screening_alerts"
  ON screening_alerts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.is_medical_staff_secure(auth.uid()));
