
-- Create table for JIRA integration settings
CREATE TABLE public.jira_integration_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  jira_url TEXT NOT NULL,
  jira_email TEXT NOT NULL,
  jira_api_token TEXT NOT NULL,
  project_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  webhook_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for support tickets
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  jira_issue_key TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  issue_type TEXT NOT NULL DEFAULT 'Bug' CHECK (issue_type IN ('Bug', 'Task', 'Story', 'Epic', 'Incident', 'Service Request')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Lowest', 'Low', 'Medium', 'High', 'Highest')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed', 'Reopened')),
  assignee TEXT,
  reporter_email TEXT,
  lovable_module TEXT,
  diagnostic_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  jira_sync_status TEXT DEFAULT 'pending' CHECK (jira_sync_status IN ('pending', 'synced', 'failed'))
);

-- Create table for SLA definitions
CREATE TABLE public.sla_definitions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID,
  issue_type TEXT NOT NULL,
  priority TEXT NOT NULL,
  response_time_hours INTEGER NOT NULL DEFAULT 24,
  resolution_time_hours INTEGER NOT NULL DEFAULT 72,
  escalation_hours INTEGER NOT NULL DEFAULT 48,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for ticket comments and updates
CREATE TABLE public.ticket_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  jira_comment_id TEXT,
  author_email TEXT NOT NULL,
  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for SLA tracking
CREATE TABLE public.sla_tracking (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sla_definition_id UUID REFERENCES public.sla_definitions(id),
  response_due_at TIMESTAMP WITH TIME ZONE,
  resolution_due_at TIMESTAMP WITH TIME ZONE,
  escalation_due_at TIMESTAMP WITH TIME ZONE,
  first_response_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  is_breached BOOLEAN DEFAULT false,
  breach_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for webhook events
CREATE TABLE public.jira_webhook_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  webhook_event_type TEXT NOT NULL,
  jira_issue_key TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}',
  processed BOOLEAN DEFAULT false,
  processing_error TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.jira_integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jira_webhook_events ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage their own JIRA settings" 
  ON public.jira_integration_settings 
  FOR ALL 
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can manage their own tickets" 
  ON public.support_tickets 
  FOR ALL 
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage SLA definitions" 
  ON public.sla_definitions 
  FOR ALL 
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  ));

CREATE POLICY "Users can view SLA definitions" 
  ON public.sla_definitions 
  FOR SELECT 
  USING (true);

CREATE POLICY "Users can view comments on their tickets" 
  ON public.ticket_comments 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM support_tickets 
    WHERE id = ticket_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can add comments to their tickets" 
  ON public.ticket_comments 
  FOR INSERT 
  WITH CHECK (EXISTS (
    SELECT 1 FROM support_tickets 
    WHERE id = ticket_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can view SLA tracking for their tickets" 
  ON public.sla_tracking 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM support_tickets 
    WHERE id = ticket_id AND user_id = auth.uid()
  ));

CREATE POLICY "System can manage SLA tracking" 
  ON public.sla_tracking 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admins can view webhook events" 
  ON public.jira_webhook_events 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  ));

-- Create indexes
CREATE INDEX idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON public.support_tickets(status);
CREATE INDEX idx_support_tickets_jira_key ON public.support_tickets(jira_issue_key);
CREATE INDEX idx_ticket_comments_ticket_id ON public.ticket_comments(ticket_id);
CREATE INDEX idx_sla_tracking_ticket_id ON public.sla_tracking(ticket_id);
CREATE INDEX idx_jira_webhook_events_processed ON public.jira_webhook_events(processed);

-- Create triggers for timestamp updates
CREATE TRIGGER update_jira_integration_settings_updated_at
  BEFORE UPDATE ON public.jira_integration_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_sla_definitions_updated_at
  BEFORE UPDATE ON public.sla_definitions
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_sla_tracking_updated_at
  BEFORE UPDATE ON public.sla_tracking
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- Insert default SLA definitions
INSERT INTO public.sla_definitions (issue_type, priority, response_time_hours, resolution_time_hours, escalation_hours) VALUES
('Bug', 'Highest', 1, 4, 2),
('Bug', 'High', 2, 8, 4),
('Bug', 'Medium', 4, 24, 12),
('Bug', 'Low', 8, 72, 24),
('Incident', 'Highest', 0.5, 2, 1),
('Incident', 'High', 1, 4, 2),
('Service Request', 'High', 4, 24, 12),
('Service Request', 'Medium', 8, 48, 24),
('Task', 'Medium', 24, 120, 72),
('Story', 'Medium', 24, 168, 96);
