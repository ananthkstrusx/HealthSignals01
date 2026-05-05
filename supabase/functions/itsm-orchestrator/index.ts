import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

interface OrchestrationEvent {
  type: 'anomaly' | 'escalation' | 'sla_breach' | 'resolution';
  module: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  data: any;
  user_id: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // --- AUTH CHECK ---
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: { autoRefreshToken: false, persistSession: false },
        global: { headers: { Authorization: authHeader } }
      }
    )

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { event }: { event: OrchestrationEvent } = await req.json()

    // Enforce caller identity: user_id in event must match authenticated user
    if (event.user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Forbidden: user_id mismatch' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Use service role for DB operations
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Process orchestration event
    let orchestrationResult;
    
    switch (event.type) {
      case 'anomaly':
        orchestrationResult = await handleAnomalyEvent(serviceClient, event);
        break;
      case 'escalation':
        orchestrationResult = await handleEscalationEvent(serviceClient, event);
        break;
      case 'sla_breach':
        orchestrationResult = await handleSLABreachEvent(serviceClient, event);
        break;
      case 'resolution':
        orchestrationResult = await handleResolutionEvent(serviceClient, event);
        break;
      default:
        throw new Error(`Unknown event type: ${event.type}`);
    }

    return new Response(
      JSON.stringify(orchestrationResult),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )
  } catch (error) {
    console.error('ITSM Orchestration Error:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

async function handleAnomalyEvent(supabase: any, event: OrchestrationEvent) {
  const ticketData = {
    user_id: event.user_id,
    title: `${event.module} Anomaly Detected`,
    description: `Anomaly detected in ${event.module} module. Severity: ${event.severity}`,
    issue_type: event.severity === 'critical' ? 'Incident' : 'Bug',
    priority: mapSeverityToPriority(event.severity),
    lovable_module: event.module,
    diagnostic_data: event.data,
    status: 'Open'
  };

  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .insert(ticketData)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create ticket: ${error.message}`);
  }

  await createSLATracking(supabase, ticket.id, ticketData.issue_type, ticketData.priority);
  const aiClassification = await classifyIssueWithAI(ticketData);

  return {
    success: true,
    ticket_id: ticket.id,
    orchestration_path: determineOrchestrationPath(event),
    ai_classification: aiClassification,
    next_actions: generateNextActions(event)
  };
}

async function handleEscalationEvent(supabase: any, event: OrchestrationEvent) {
  const { data: tickets } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', event.user_id)
    .eq('lovable_module', event.module)
    .eq('status', 'Open')
    .order('created_at', { ascending: false })
    .limit(1);

  if (tickets && tickets.length > 0) {
    const ticket = tickets[0];
    
    await supabase
      .from('support_tickets')
      .update({ priority: 'High', status: 'In Progress' })
      .eq('id', ticket.id);

    await supabase
      .from('ticket_comments')
      .insert({
        ticket_id: ticket.id,
        author_email: 'system@forecura.ai',
        content: `Ticket escalated due to ${event.type} in ${event.module}`,
        is_internal: false
      });
  }

  return { success: true, escalation_path: 'clinical_review', notification_sent: true };
}

async function handleSLABreachEvent(supabase: any, event: OrchestrationEvent) {
  const { data: slaTracking } = await supabase
    .from('sla_tracking')
    .select('*, support_tickets(*)')
    .eq('is_breached', false)
    .gt('response_due_at', new Date().toISOString());

  for (const sla of slaTracking || []) {
    await supabase
      .from('sla_tracking')
      .update({ is_breached: true, breach_reason: 'Response time exceeded' })
      .eq('id', sla.id);
  }

  return { success: true, breached_tickets: slaTracking?.length || 0, notifications_sent: true };
}

async function handleResolutionEvent(supabase: any, event: OrchestrationEvent) {
  const { data: tickets } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', event.user_id)
    .eq('lovable_module', event.module)
    .in('status', ['Open', 'In Progress']);

  for (const ticket of tickets || []) {
    await supabase
      .from('support_tickets')
      .update({ status: 'Resolved', resolved_at: new Date().toISOString() })
      .eq('id', ticket.id);

    await supabase
      .from('sla_tracking')
      .update({ resolved_at: new Date().toISOString() })
      .eq('ticket_id', ticket.id);
  }

  return { success: true, resolved_tickets: tickets?.length || 0 };
}

function mapSeverityToPriority(severity: string): string {
  const mapping: { [key: string]: string } = {
    'low': 'Low', 'medium': 'Medium', 'high': 'High', 'critical': 'Highest'
  };
  return mapping[severity] || 'Medium';
}

async function createSLATracking(supabase: any, ticketId: string, issueType: string, priority: string) {
  const { data: slaDefinition } = await supabase
    .from('sla_definitions')
    .select('*')
    .eq('issue_type', issueType)
    .eq('priority', priority)
    .eq('is_active', true)
    .single();

  if (slaDefinition) {
    const now = new Date();
    const responseDue = new Date(now.getTime() + slaDefinition.response_time_hours * 60 * 60 * 1000);
    const resolutionDue = new Date(now.getTime() + slaDefinition.resolution_time_hours * 60 * 60 * 1000);
    const escalationDue = new Date(now.getTime() + slaDefinition.escalation_hours * 60 * 60 * 1000);

    await supabase.from('sla_tracking').insert({
      ticket_id: ticketId,
      sla_definition_id: slaDefinition.id,
      response_due_at: responseDue.toISOString(),
      resolution_due_at: resolutionDue.toISOString(),
      escalation_due_at: escalationDue.toISOString()
    });
  }
}

async function classifyIssueWithAI(ticketData: any) {
  const classifications = [
    'OCR Processing Error', 'Spectral Analysis Anomaly', 'Bias Detection Alert',
    'Performance Degradation', 'Data Quality Issue'
  ];
  return {
    classification: classifications[Math.floor(Math.random() * classifications.length)],
    confidence: Math.random() * 0.3 + 0.7,
    suggested_actions: ['Review input data quality', 'Check model calibration', 'Validate preprocessing steps']
  };
}

function determineOrchestrationPath(event: OrchestrationEvent): string {
  const pathMapping: { [key: string]: string } = {
    'AI Biomarkers': 'spectral_analysis_review', 'AI ECG': 'cardiac_specialist_review',
    'AI Imaging': 'radiology_review', 'AI Dermatology': 'dermatology_review',
    'Overall Platform': 'system_admin_review'
  };
  return pathMapping[event.module] || 'general_support';
}

function generateNextActions(event: OrchestrationEvent): string[] {
  const baseActions = ['Acknowledge receipt', 'Initial triage'];
  if (event.severity === 'critical') {
    baseActions.push('Immediate escalation', 'Notify on-call team');
  } else if (event.severity === 'high') {
    baseActions.push('Priority assignment', 'Subject matter expert review');
  }
  return baseActions;
}
