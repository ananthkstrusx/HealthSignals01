/**
 * Physician Routing Service
 * Handles: create request, accept, decline, auto-route, escalation checks.
 */

import { supabase } from '@/integrations/supabase/client';
import { computeTriageScore, type TriagePriority } from './triageService';

export interface RoutingRequest {
  id: string;
  patient_id: string;
  physician_id: string;
  status: string;
  priority: string;
  risk_score: number;
  sla_deadline_at: string | null;
  escalation_level: number;
  ai_match_score: number | null;
  ai_match_factors: Record<string, unknown> | null;
  accepted_at: string | null;
  declined_at: string | null;
  routed_at: string | null;
  routed_to_physician_id: string | null;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Create a new care team routing request from patient to physician.
 */
export async function createCareRequest(
  patientId: string,
  physicianId: string,
  triageInputs?: {
    afibRisk?: number;
    hrv?: number;
    stressLevel?: number;
    glucose?: number;
    circadianRAI?: number;
  }
): Promise<{ success: boolean; requestId?: string; error?: string }> {
  const triage = computeTriageScore(triageInputs ?? {});

  const { data, error } = await supabase
    .from('care_team_routing_requests')
    .insert([{
      patient_id: patientId,
      physician_id: physicianId,
      status: 'pending',
      priority: triage.priority,
      risk_score: triage.riskScore,
      sla_deadline_at: triage.slaDeadlineAt.toISOString(),
      escalation_level: 1,
      ai_match_factors: triage.factors as any,
    }])
    .select('id')
    .single();

  if (error) {
    console.error('Failed to create care request:', error);
    return { success: false, error: error.message };
  }

  return { success: true, requestId: data.id };
}

/**
 * Physician accepts a routing request → triggers consent flow.
 */
export async function acceptRequest(requestId: string): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('care_team_routing_requests')
    .update({
      status: 'accepted',
      accepted_at: new Date().toISOString(),
    })
    .eq('id', requestId);

  if (error) {
    console.error('Failed to accept request:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Physician declines a routing request → triggers auto-route.
 */
export async function declineRequest(
  requestId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('care_team_routing_requests')
    .update({
      status: 'declined',
      declined_at: new Date().toISOString(),
      decline_reason: reason ?? null,
    })
    .eq('id', requestId);

  if (error) {
    console.error('Failed to decline request:', error);
    return { success: false, error: error.message };
  }

  // Trigger auto-route
  await autoRoute(requestId);

  return { success: true };
}

/**
 * AI-based auto-routing: finds next best physician match.
 * Factors: specialty, load (fewer pending requests = better), availability.
 */
export async function autoRoute(requestId: string): Promise<{ success: boolean; routedTo?: string; error?: string }> {
  // Get the original request
  const { data: request, error: fetchError } = await supabase
    .from('care_team_routing_requests')
    .select('*')
    .eq('id', requestId)
    .single();

  if (fetchError || !request) {
    return { success: false, error: 'Could not fetch request' };
  }

  // Find available physicians from profiles (excluding the declined one)
  const { data: physicians } = await supabase
    .from('profiles')
    .select('id, first_name')
    .neq('id', request.physician_id)
    .limit(20);

  if (!physicians || physicians.length === 0) {
    // Escalate if no physicians available
    await escalateRequest(requestId, request.physician_id, null, request.escalation_level + 1, 'No available physicians for auto-routing');
    return { success: false, error: 'No available physicians' };
  }

  // Simple AI scoring: count pending requests per physician (lower = better)
  const scoredPhysicians = await Promise.all(
    physicians.map(async (p) => {
      const { count } = await supabase
        .from('care_team_routing_requests')
        .select('*', { count: 'exact', head: true })
        .eq('physician_id', p.id)
        .eq('status', 'pending');

      return {
        id: p.id,
        name: p.first_name,
        pendingLoad: count ?? 0,
        matchScore: Math.max(0, 1 - ((count ?? 0) / 10)),
      };
    })
  );

  // Sort by match score (descending)
  scoredPhysicians.sort((a, b) => b.matchScore - a.matchScore);
  const bestMatch = scoredPhysicians[0];

  // Update original request
  const { error: updateError } = await supabase
    .from('care_team_routing_requests')
    .update({
      status: 'auto_routed',
      routed_at: new Date().toISOString(),
      routed_to_physician_id: bestMatch.id,
      ai_match_score: bestMatch.matchScore,
      ai_match_factors: {
        selectedPhysician: bestMatch.name,
        pendingLoad: bestMatch.pendingLoad,
        matchScore: bestMatch.matchScore,
        candidatesEvaluated: scoredPhysicians.length,
      },
    })
    .eq('id', requestId);

  if (updateError) {
    return { success: false, error: updateError.message };
  }

  // Create new pending request for the routed physician
  const triage = computeTriageScore({});
  await supabase
    .from('care_team_routing_requests')
    .insert({
      patient_id: request.patient_id,
      physician_id: bestMatch.id,
      status: 'pending',
      priority: request.priority as TriagePriority,
      risk_score: request.risk_score,
      sla_deadline_at: triage.slaDeadlineAt.toISOString(),
      escalation_level: (request.escalation_level ?? 1) + 1,
    });

  // Log escalation
  await escalateRequest(requestId, request.physician_id, bestMatch.id, (request.escalation_level ?? 1) + 1, 'Auto-routed after decline');

  return { success: true, routedTo: bestMatch.id };
}

/**
 * Log an escalation event.
 */
async function escalateRequest(
  requestId: string,
  fromPhysicianId: string | null,
  toPhysicianId: string | null,
  level: number,
  reason: string
): Promise<void> {
  await supabase
    .from('clinical_escalation_log')
    .insert({
      request_id: requestId,
      from_physician_id: fromPhysicianId,
      to_physician_id: toPhysicianId,
      escalation_level: level,
      reason,
    });
}

/**
 * Check for SLA breaches and escalate overdue requests.
 */
export async function checkEscalations(): Promise<number> {
  const { data: overdue } = await supabase
    .from('care_team_routing_requests')
    .select('*')
    .eq('status', 'pending')
    .lt('sla_deadline_at', new Date().toISOString());

  if (!overdue || overdue.length === 0) return 0;

  let escalated = 0;
  for (const req of overdue) {
    const newLevel = (req.escalation_level ?? 1) + 1;

    if (newLevel <= 4) {
      await supabase
        .from('care_team_routing_requests')
        .update({
          status: 'escalated',
          escalation_level: newLevel,
        })
        .eq('id', req.id);

      await escalateRequest(req.id, req.physician_id, null, newLevel, `SLA breach — escalation level ${newLevel}`);
      escalated++;
    }
  }

  return escalated;
}

/**
 * Fetch pending requests for a clinician.
 */
export async function fetchPendingRequests(physicianId: string): Promise<RoutingRequest[]> {
  const { data, error } = await supabase
    .from('care_team_routing_requests')
    .select('*')
    .eq('physician_id', physicianId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch pending requests:', error);
    return [];
  }

  return (data ?? []) as unknown as RoutingRequest[];
}

/**
 * Fetch patient's routing request status.
 */
export async function fetchPatientRequests(patientId: string): Promise<RoutingRequest[]> {
  const { data, error } = await supabase
    .from('care_team_routing_requests')
    .select('*')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to fetch patient requests:', error);
    return [];
  }

  return (data ?? []) as unknown as RoutingRequest[];
}
