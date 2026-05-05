/**
 * Audit Service
 * Tracks calibration changes and access for compliance
 */

import { supabase } from '@/integrations/supabase/client';

export interface AuditEntry {
  id?: string;
  userId: string;
  eventType: 'calibration_added' | 'calibration_updated' | 'calibration_removed' | 'calibration_reset' | 'lab_uploaded' | 'scan_calibrated';
  metricType?: string;
  previousValue?: number;
  newValue?: number;
  source: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export async function logCalibrationAudit(entry: AuditEntry): Promise<boolean> {
  try {
    await supabase
      .from('acuvital_twinsphere_audit')
      .insert({
        user_id: entry.userId,
        event_type: entry.eventType,
        event_category: 'calibration',
        event_details: {
          metric_type: entry.metricType,
          previous_value: entry.previousValue,
          new_value: entry.newValue,
          source: entry.source,
          ...entry.metadata,
        },
        created_at: entry.timestamp,
        patient_visible: false,
        admin_phi_visible: true,
        compliance_visible: true,
      });

    return true;
  } catch (error) {
    console.error('Failed to log calibration audit:', error);
    return false;
  }
}

export async function getCalibrationAuditLog(
  userId: string,
  daysBack: number = 30
): Promise<AuditEntry[]> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    const { data } = await supabase
      .from('acuvital_twinsphere_audit')
      .select('*')
      .eq('user_id', userId)
      .eq('event_category', 'calibration')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });

    return (data || []).map(d => ({
      id: d.id,
      userId: d.user_id,
      eventType: d.event_type as AuditEntry['eventType'],
      metricType: (d.event_details as Record<string, unknown>)?.metric_type as string,
      previousValue: (d.event_details as Record<string, unknown>)?.previous_value as number,
      newValue: (d.event_details as Record<string, unknown>)?.new_value as number,
      source: (d.event_details as Record<string, unknown>)?.source as string || 'unknown',
      timestamp: d.created_at || new Date().toISOString(),
      metadata: d.event_details as Record<string, unknown>,
    }));
  } catch (error) {
    console.error('Failed to get calibration audit log:', error);
    return [];
  }
}

export async function logLabUpload(
  userId: string,
  parameters: Array<{ name: string; value: number }>,
  source: string
): Promise<void> {
  for (const param of parameters) {
    await logCalibrationAudit({
      userId,
      eventType: 'lab_uploaded',
      metricType: param.name,
      newValue: param.value,
      source,
      timestamp: new Date().toISOString(),
    });
  }
}

export async function logCalibrationReset(
  userId: string,
  category: string,
  removedCount: number
): Promise<void> {
  await logCalibrationAudit({
    userId,
    eventType: 'calibration_reset',
    source: 'user_initiated',
    timestamp: new Date().toISOString(),
    metadata: {
      category,
      removed_count: removedCount,
    },
  });
}

// Additional exports for useCalibration hook compatibility
import { CalibrationAuditEntry, ScanQualityAssessment } from './stateTypes';

export function logScanAccepted(
  userId: string,
  scanId: string,
  quality: ScanQualityAssessment,
  parameter: string
): void {
  logCalibrationAudit({
    userId,
    eventType: 'scan_calibrated',
    metricType: parameter,
    newValue: quality.signalQuality,
    source: 'scan',
    timestamp: new Date().toISOString(),
    metadata: { scanId, quality: quality.signalQuality },
  });
}

export function logScanRejected(
  userId: string,
  scanId: string,
  quality: ScanQualityAssessment
): void {
  console.log(`Scan rejected for ${userId}: ${scanId}`, quality.rejectionReasons);
}

export function getRecentAuditEntries(userId: string, count: number = 20): CalibrationAuditEntry[] {
  // Would be async in production - returns empty for now
  return [];
}

export function getAuditSummary(userId: string): {
  totalEntries: number;
  scansAccepted: number;
  scansRejected: number;
  baselineUpdates: number;
  personalizationUpdates: number;
  stateTransitions: number;
  resets: number;
  lastActivity: string | null;
} {
  return {
    totalEntries: 0,
    scansAccepted: 0,
    scansRejected: 0,
    baselineUpdates: 0,
    personalizationUpdates: 0,
    stateTransitions: 0,
    resets: 0,
    lastActivity: null,
  };
}
