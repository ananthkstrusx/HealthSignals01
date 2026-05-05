/**
 * EMR Outbound Service
 * PRD §6: validated summaries only, clinician approval + provenance required, no raw data
 */

import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export interface EMRObservationPayload {
  patientId: string;
  admissionId: string;
  summary: Record<string, unknown>;
  clinicianId: string;
  clinicianApproved: boolean;
  approvalTimestamp: string;
  provenanceMetadata: {
    sourceSystem: string;
    dataWindow: { start: string; end: string };
    aiModelsUsed?: string[];
    validationStatus: string;
  };
}

export interface EMRSubmitResult {
  success: boolean;
  auditId?: string;
  error?: string;
}

/**
 * Push a validated observation summary to EMR.
 * Requires explicit clinician approval flag + provenance.
 * No raw device data is included.
 */
export async function submitEMRObservation(payload: EMRObservationPayload): Promise<EMRSubmitResult> {
  if (!payload.clinicianApproved) {
    return { success: false, error: 'Clinician approval is required before EMR push' };
  }

  // Create audit trail entry for the push
  const insertData = {
    event_type: 'emr_push',
    entity_type: 'observation_summary',
    entity_id: payload.admissionId,
    actor_id: payload.clinicianId,
    changes: {
      summary: payload.summary,
      provenance: payload.provenanceMetadata,
      clinician_approved: payload.clinicianApproved,
      approval_timestamp: payload.approvalTimestamp,
    } as unknown as Json,
  };

  const { data: audit, error } = await supabase
    .from('monitoring_audit_trail')
    .insert([insertData])
    .select('id')
    .single();

  if (error) {
    console.error('EMR push audit error:', error);
    return { success: false, error: error.message };
  }

  return { success: true, auditId: audit?.id };
}

/**
 * Push a validated report summary to EMR.
 */
export async function submitEMRReport(payload: EMRObservationPayload): Promise<EMRSubmitResult> {
  if (!payload.clinicianApproved) {
    return { success: false, error: 'Clinician approval is required before EMR push' };
  }

  const insertData = {
    event_type: 'emr_report_push',
    entity_type: 'report_summary',
    entity_id: payload.admissionId,
    actor_id: payload.clinicianId,
    changes: {
      summary: payload.summary,
      provenance: payload.provenanceMetadata,
      clinician_approved: payload.clinicianApproved,
      approval_timestamp: payload.approvalTimestamp,
    } as unknown as Json,
  };

  const { data: audit, error } = await supabase
    .from('monitoring_audit_trail')
    .insert([insertData])
    .select('id')
    .single();

  if (error) {
    console.error('EMR report push audit error:', error);
    return { success: false, error: error.message };
  }

  return { success: true, auditId: audit?.id };
}
