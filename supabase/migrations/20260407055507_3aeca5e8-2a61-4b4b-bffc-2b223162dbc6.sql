
DROP POLICY "System inserts escalations" ON public.clinical_escalation_log;

CREATE POLICY "Authorized inserts to escalation log"
  ON public.clinical_escalation_log FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.care_team_routing_requests r
      WHERE r.id = request_id
        AND (r.physician_id = auth.uid() OR r.routed_to_physician_id = auth.uid())
    )
    OR public.is_elevated_admin()
  );
