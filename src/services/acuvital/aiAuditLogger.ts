/**
 * AcuVital AI Audit Logger
 * 
 * Immutable logging for all AI interpretation events
 * HIPAA/PDPA compliance
 */

import { supabase } from '@/integrations/supabase/client';

export interface AIAuditEntry {
  patientId: string;
  viewerId: string;
  viewerRole: string;
  consentId?: string;
  aiAllowed: boolean;
  denialReason?: string;
  modelVersion: string;
  interpretationType: 'patient' | 'physician';
  confidenceLevel?: string;
  flaggedItems?: string[];
  inputVitalsSummary?: Record<string, unknown>;
  timeWindowStart?: Date;
  timeWindowEnd?: Date;
  readingsCount?: number;
}

export class AcuVitalAIAuditLogger {
  /**
   * Log an AI interpretation event
   * This is called for EVERY AI generation attempt (success or denial)
   */
  static async logAIEvent(entry: AIAuditEntry): Promise<{ success: boolean; error?: string }> {
    try {
      // Use type assertion since the types file may not be updated yet
      const { error } = await supabase
        .from('acuvital_ai_audit')
        .insert([{
          patient_id: entry.patientId,
          viewer_id: entry.viewerId,
          viewer_role: entry.viewerRole,
          consent_id: entry.consentId || null,
          ai_allowed: entry.aiAllowed,
          denial_reason: entry.denialReason || null,
          model_version: entry.modelVersion,
          interpretation_type: entry.interpretationType,
          confidence_level: entry.confidenceLevel || null,
          flagged_items: entry.flaggedItems || null,
          input_vitals_summary: entry.inputVitalsSummary as Record<string, unknown> || null,
          time_window_start: entry.timeWindowStart?.toISOString() || null,
          time_window_end: entry.timeWindowEnd?.toISOString() || null,
          readings_count: entry.readingsCount || null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        }] as any);

      if (error) {
        console.error('Failed to log AI audit event:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error('AI audit logging error:', err);
      return { success: false, error: 'Unexpected error logging AI event' };
    }
  }

  /**
   * Get AI audit trail for a patient (patient's own data)
   */
  static async getPatientAIAuditTrail(
    patientId: string,
    limit = 50
  ): Promise<{ data: AIAuditRecord[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('acuvital_ai_audit')
        .select('*')
        .eq('patient_id', patientId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        return { data: [], error: error.message };
      }

      return { data: data as AIAuditRecord[] };
    } catch (err) {
      return { data: [], error: 'Failed to fetch AI audit trail' };
    }
  }

  /**
   * Get AI generation statistics for a viewer
   */
  static async getViewerAIStats(
    viewerId: string
  ): Promise<{ totalGenerations: number; thisWeek: number; denials: number }> {
    try {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const { data, error } = await supabase
        .from('acuvital_ai_audit')
        .select('ai_allowed, timestamp')
        .eq('viewer_id', viewerId);

      if (error || !data) {
        return { totalGenerations: 0, thisWeek: 0, denials: 0 };
      }

      const totalGenerations = data.filter(d => d.ai_allowed).length;
      const thisWeek = data.filter(
        d => d.ai_allowed && new Date(d.timestamp) >= weekAgo
      ).length;
      const denials = data.filter(d => !d.ai_allowed).length;

      return { totalGenerations, thisWeek, denials };
    } catch {
      return { totalGenerations: 0, thisWeek: 0, denials: 0 };
    }
  }
}

export interface AIAuditRecord {
  id: string;
  timestamp: string;
  patient_id: string;
  viewer_id: string;
  viewer_role: string;
  consent_id: string | null;
  ai_allowed: boolean;
  denial_reason: string | null;
  model_version: string;
  interpretation_type: 'patient' | 'physician';
  confidence_level: string | null;
  flagged_items: string[] | null;
  input_vitals_summary: Record<string, unknown> | null;
  time_window_start: string | null;
  time_window_end: string | null;
  readings_count: number | null;
}

export default AcuVitalAIAuditLogger;
