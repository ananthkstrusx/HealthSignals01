
-- Add new columns to support_tickets for expanded data model
ALTER TABLE public.support_tickets 
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'technical_issue',
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'portal',
  ADD COLUMN IF NOT EXISTS application text,
  ADD COLUMN IF NOT EXISTS environment text DEFAULT 'production',
  ADD COLUMN IF NOT EXISTS assigned_team text,
  ADD COLUMN IF NOT EXISTS escalation_level integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sla_deadline timestamptz,
  ADD COLUMN IF NOT EXISTS ai_classification jsonb,
  ADD COLUMN IF NOT EXISTS resolution_notes text,
  ADD COLUMN IF NOT EXISTS acknowledged_at timestamptz;

-- Knowledge Base table
CREATE TABLE IF NOT EXISTS public.support_knowledge_base (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  tags text[] DEFAULT '{}',
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_published boolean DEFAULT false,
  view_count integer DEFAULT 0,
  helpful_count integer DEFAULT 0,
  source_ticket_id uuid REFERENCES public.support_tickets(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.support_knowledge_base ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read published KB articles"
  ON public.support_knowledge_base FOR SELECT TO authenticated
  USING (is_published = true OR author_id = auth.uid());

CREATE POLICY "Staff can manage KB articles"
  ON public.support_knowledge_base FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'pa_admin') OR
    public.has_role(auth.uid(), 'org_admin') OR
    public.has_role(auth.uid(), 'super_user')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'pa_admin') OR
    public.has_role(auth.uid(), 'org_admin') OR
    public.has_role(auth.uid(), 'super_user')
  );

-- Ticket Escalation Log
CREATE TABLE IF NOT EXISTS public.ticket_escalation_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  from_level integer NOT NULL DEFAULT 0,
  to_level integer NOT NULL,
  reason text NOT NULL,
  escalated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  auto_escalated boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.ticket_escalation_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read escalation logs"
  ON public.ticket_escalation_log FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert escalation logs"
  ON public.ticket_escalation_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

-- Support Audit Log
CREATE TABLE IF NOT EXISTS public.support_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  action text NOT NULL,
  field_changed text,
  old_value text,
  new_value text,
  performed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.support_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read audit logs"
  ON public.support_audit_log FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert audit logs"
  ON public.support_audit_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);
