/**
 * Layer 4: Audit Trail & Explainability
 * Generate traceable correction logs for clinical and regulatory review
 */

import { CorrectionAuditLog, BiomarkerValues, CorrectionDeltas, CorrectionWeights } from './types';

const CORRECTION_VERSION = '1.0.0';

/**
 * Generate audit-ready correction trace for biomarker estimation
 * 
 * Inputs: rppg_values, lab_values, deltas, weights, corrected_values, flags
 * Output: Structured log with timestamp, source, correction logic, and final status
 */
export function createAuditLog(
  userId: string,
  biomarker: string,
  rppgValue: number,
  correctedValue: number,
  delta: number,
  weight: number,
  flag: string,
  confidence: number,
  labValue?: number,
  source: 'rPPG' | 'lab' | 'calibrated' = 'calibrated'
): CorrectionAuditLog {
  const correctionLogic = labValue 
    ? `Lab-anchored correction: rPPG=${rppgValue} → Lab=${labValue} (Δ=${delta.toFixed(2)}, w=${weight})`
    : `Delta-based correction: rPPG=${rppgValue} + (${weight} × ${delta.toFixed(2)}) = ${correctedValue.toFixed(2)}`;
  
  return {
    timestamp: new Date().toISOString(),
    userId,
    biomarker,
    rppgValue,
    labValue,
    delta,
    weight,
    correctedValue,
    flag,
    confidence,
    source,
    correctionLogic,
    version: CORRECTION_VERSION
  };
}

/**
 * Generate comprehensive audit trail for all biomarkers
 */
export function createBatchAuditLogs(
  userId: string,
  rppgValues: BiomarkerValues,
  correctedValues: BiomarkerValues,
  deltas: CorrectionDeltas,
  weights: CorrectionWeights,
  flags: { [key: string]: string },
  confidenceScores: { [key: string]: number },
  labValues?: BiomarkerValues
): CorrectionAuditLog[] {
  const logs: CorrectionAuditLog[] = [];
  
  for (const biomarker in correctedValues) {
    const rppg = rppgValues[biomarker];
    const corrected = correctedValues[biomarker];
    const delta = deltas[biomarker];
    const weight = weights[biomarker] || 1.0;
    const flag = flags[biomarker] || 'UNKNOWN';
    const confidence = confidenceScores[biomarker] || 0.5;
    const lab = labValues?.[biomarker];
    
    if (rppg !== undefined && corrected !== undefined && delta !== undefined) {
      logs.push(createAuditLog(
        userId,
        biomarker,
        rppg,
        corrected,
        delta,
        weight,
        flag,
        confidence,
        lab
      ));
    }
  }
  
  return logs;
}

/**
 * Store audit log to localStorage
 */
export async function storeAuditLog(log: CorrectionAuditLog): Promise<void> {
  const key = `vitalfusion_audit_${log.userId}`;
  const stored = localStorage.getItem(key);
  const logs = stored ? JSON.parse(stored) : [];
  
  logs.push(log);
  
  // Keep last 100 logs per user
  const recentLogs = logs.slice(-100);
  const { encryptedMedicalStorage } = await import('../../encryptedMedicalStorage');
  await encryptedMedicalStorage.setItem(key, recentLogs, 'calibration');
}

/**
 * Store batch audit logs
 */
export function storeBatchAuditLogs(logs: CorrectionAuditLog[]): void {
  logs.forEach(log => storeAuditLog(log));
}

/**
 * Retrieve audit logs for a user
 */
export function getAuditLogs(
  userId: string,
  biomarker?: string,
  limit: number = 50
): CorrectionAuditLog[] {
  const key = `vitalfusion_audit_${userId}`;
  const stored = localStorage.getItem(key);
  
  if (!stored) return [];
  
  let logs: CorrectionAuditLog[] = JSON.parse(stored);
  
  // Filter by biomarker if specified
  if (biomarker) {
    logs = logs.filter(log => log.biomarker === biomarker);
  }
  
  // Return most recent
  return logs.slice(-limit).reverse();
}

/**
 * Generate human-readable audit report
 */
export function generateAuditReport(
  logs: CorrectionAuditLog[]
): string {
  if (logs.length === 0) {
    return 'No audit logs available.';
  }
  
  let report = '=== VitalFusion Layered Correction Audit Report ===\n\n';
  report += `Generated: ${new Date().toISOString()}\n`;
  report += `Version: ${CORRECTION_VERSION}\n`;
  report += `Total Entries: ${logs.length}\n\n`;
  
  logs.forEach((log, index) => {
    report += `--- Entry ${index + 1} ---\n`;
    report += `Timestamp: ${log.timestamp}\n`;
    report += `Biomarker: ${log.biomarker}\n`;
    report += `rPPG Value: ${log.rppgValue.toFixed(2)}\n`;
    if (log.labValue !== undefined) {
      report += `Lab Value: ${log.labValue.toFixed(2)}\n`;
    }
    report += `Delta: ${log.delta.toFixed(2)}\n`;
    report += `Weight: ${log.weight.toFixed(2)}\n`;
    report += `Corrected Value: ${log.correctedValue.toFixed(2)}\n`;
    report += `Flag: ${log.flag}\n`;
    report += `Confidence: ${(log.confidence * 100).toFixed(1)}%\n`;
    report += `Logic: ${log.correctionLogic}\n`;
    report += `Source: ${log.source}\n\n`;
  });
  
  return report;
}

/**
 * Export audit logs as JSON
 */
export function exportAuditLogsJSON(
  userId: string,
  biomarker?: string
): string {
  const logs = getAuditLogs(userId, biomarker, 1000);
  return JSON.stringify({
    version: CORRECTION_VERSION,
    exportDate: new Date().toISOString(),
    userId,
    biomarker: biomarker || 'all',
    totalLogs: logs.length,
    logs
  }, null, 2);
}

/**
 * Clear audit logs for a user (GDPR compliance)
 */
export function clearAuditLogs(userId: string): void {
  const key = `vitalfusion_audit_${userId}`;
  localStorage.removeItem(key);
}
