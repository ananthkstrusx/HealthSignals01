/**
 * Principle #2: Consistency Gating (Temporal Physiology)
 * 
 * Enforces physiological plausibility constraints when multiple scans occur
 * within a short window. Rejects implausible deltas and flags instability
 * as signal degradation rather than health changes.
 */

import type {
  ConsistencyGateEnforcement,
  PhysiologicalDeltaLimits,
  PlausibilityStatus
} from '@/types/clinicalResponsibility';

// Physiologically-based maximum delta limits per minute
export const DEFAULT_PHYSIOLOGICAL_LIMITS: PhysiologicalDeltaLimits = {
  heartRate: { maxDeltaPerMinute: 30 }, // BPM - can change rapidly with activity
  systolicBP: { maxDeltaPerMinute: 20 }, // mmHg
  diastolicBP: { maxDeltaPerMinute: 15 }, // mmHg
  spo2: { maxDeltaPerMinute: 5 }, // % - relatively stable
  respiratoryRate: { maxDeltaPerMinute: 10 }, // breaths/min
  bloodGlucose: { maxDeltaPerMinute: 10 }, // mg/dL - changes slowly
  temperature: { maxDeltaPerMinute: 0.5 } // °C - very stable
};

// Extended limits for biomarkers (slower physiological dynamics)
export const BIOMARKER_DELTA_LIMITS: Record<string, { maxDeltaPerMinute: number }> = {
  hemoglobin: { maxDeltaPerMinute: 0.1 }, // g/dL
  hba1c: { maxDeltaPerMinute: 0.01 }, // % - changes over weeks
  cholesterol: { maxDeltaPerMinute: 1 }, // mg/dL
  creatinine: { maxDeltaPerMinute: 0.05 }, // mg/dL
  bilirubin: { maxDeltaPerMinute: 0.1 }, // mg/dL
  albumin: { maxDeltaPerMinute: 0.05 } // g/dL
};

interface ScanRecord {
  scanId: string;
  timestamp: Date;
  values: Record<string, number>;
}

interface DeltaViolation {
  parameter: string;
  previousValue: number;
  currentValue: number;
  delta: number;
  maxAllowedDelta: number;
  timeDeltaSeconds: number;
}

/**
 * Get the maximum allowed delta for a parameter over a time period
 */
function getMaxAllowedDelta(parameter: string, timeDeltaSeconds: number): number {
  const timeDeltaMinutes = timeDeltaSeconds / 60;
  
  // Check vitals first
  const vitalLimit = DEFAULT_PHYSIOLOGICAL_LIMITS[parameter as keyof PhysiologicalDeltaLimits];
  if (vitalLimit) {
    return vitalLimit.maxDeltaPerMinute * timeDeltaMinutes;
  }
  
  // Check biomarkers
  const biomarkerLimit = BIOMARKER_DELTA_LIMITS[parameter.toLowerCase()];
  if (biomarkerLimit) {
    return biomarkerLimit.maxDeltaPerMinute * timeDeltaMinutes;
  }
  
  // Default: allow 10% change per minute for unknown parameters
  return 0.1 * timeDeltaMinutes;
}

/**
 * Determine plausibility status based on violations
 */
function determinePlausibility(violations: DeltaViolation[]): PlausibilityStatus {
  if (violations.length === 0) {
    return 'plausible';
  }
  
  // Calculate severity - how much did values exceed limits?
  const severities = violations.map(v => Math.abs(v.delta) / v.maxAllowedDelta);
  const maxSeverity = Math.max(...severities);
  
  if (maxSeverity > 2.0 || violations.length >= 3) {
    return 'implausible';
  }
  
  return 'borderline';
}

/**
 * Calculate confidence reduction based on violations
 */
function calculateConfidenceReduction(violations: DeltaViolation[], plausibility: PlausibilityStatus): number {
  if (violations.length === 0) {
    return 0;
  }
  
  // Base reduction on plausibility
  let baseReduction = 0;
  switch (plausibility) {
    case 'plausible': baseReduction = 0; break;
    case 'borderline': baseReduction = 0.15; break;
    case 'implausible': baseReduction = 0.35; break;
  }
  
  // Add per-violation penalty (up to 0.3 more)
  const violationPenalty = Math.min(violations.length * 0.05, 0.3);
  
  return Math.min(baseReduction + violationPenalty, 0.6);
}

/**
 * Evaluate temporal consistency between current and previous scans
 */
export function evaluateTemporalConsistency(
  currentScan: ScanRecord,
  previousScans: ScanRecord[],
  maxWindowMinutes: number = 30
): ConsistencyGateEnforcement {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Temporal consistency evaluation started`);
  auditLog.push(`[${timestamp}] Current scan: ${currentScan.scanId}, Previous scans: ${previousScans.length}`);
  
  // No previous scans = automatically consistent
  if (previousScans.length === 0) {
    auditLog.push(`[${timestamp}] No previous scans - marking as consistent`);
    return {
      isConsistent: true,
      plausibilityStatus: 'plausible',
      temporalWindow: {
        startTime: currentScan.timestamp,
        endTime: currentScan.timestamp,
        scanCount: 1
      },
      deltaViolations: [],
      confidenceReduction: 0,
      flaggedAsSignalDegradation: false,
      auditLog
    };
  }
  
  // Filter to scans within the window
  const windowStart = new Date(currentScan.timestamp.getTime() - maxWindowMinutes * 60 * 1000);
  const relevantScans = previousScans.filter(s => s.timestamp >= windowStart);
  
  auditLog.push(`[${timestamp}] Relevant scans in ${maxWindowMinutes}min window: ${relevantScans.length}`);
  
  if (relevantScans.length === 0) {
    auditLog.push(`[${timestamp}] No scans in temporal window - marking as consistent`);
    return {
      isConsistent: true,
      plausibilityStatus: 'plausible',
      temporalWindow: {
        startTime: windowStart,
        endTime: currentScan.timestamp,
        scanCount: 1
      },
      deltaViolations: [],
      confidenceReduction: 0,
      flaggedAsSignalDegradation: false,
      auditLog
    };
  }
  
  // Find the most recent scan for comparison
  const mostRecentScan = relevantScans.reduce((latest, scan) => 
    scan.timestamp > latest.timestamp ? scan : latest
  );
  
  const timeDeltaMs = currentScan.timestamp.getTime() - mostRecentScan.timestamp.getTime();
  const timeDeltaSeconds = timeDeltaMs / 1000;
  
  auditLog.push(`[${timestamp}] Comparing with scan ${mostRecentScan.scanId} (${timeDeltaSeconds.toFixed(0)}s ago)`);
  
  // Check each parameter for physiological plausibility
  const violations: DeltaViolation[] = [];
  
  for (const [param, currentValue] of Object.entries(currentScan.values)) {
    const previousValue = mostRecentScan.values[param];
    if (previousValue === undefined) continue;
    
    const delta = Math.abs(currentValue - previousValue);
    const maxAllowedDelta = getMaxAllowedDelta(param, timeDeltaSeconds);
    
    if (delta > maxAllowedDelta) {
      const violation: DeltaViolation = {
        parameter: param,
        previousValue,
        currentValue,
        delta,
        maxAllowedDelta,
        timeDeltaSeconds
      };
      violations.push(violation);
      
      auditLog.push(`[${timestamp}] VIOLATION: ${param} changed ${delta.toFixed(2)} (max allowed: ${maxAllowedDelta.toFixed(2)}) in ${timeDeltaSeconds.toFixed(0)}s`);
    }
  }
  
  // Determine plausibility and confidence reduction
  const plausibilityStatus = determinePlausibility(violations);
  const confidenceReduction = calculateConfidenceReduction(violations, plausibilityStatus);
  const flaggedAsSignalDegradation = plausibilityStatus === 'implausible';
  
  auditLog.push(`[${timestamp}] Plausibility: ${plausibilityStatus}, Confidence reduction: ${(confidenceReduction * 100).toFixed(0)}%`);
  
  if (flaggedAsSignalDegradation) {
    auditLog.push(`[${timestamp}] FLAGGED as signal degradation - values marked as unreliable`);
  }
  
  auditLog.push(`[${timestamp}] Temporal consistency evaluation completed`);
  
  return {
    isConsistent: violations.length === 0,
    plausibilityStatus,
    temporalWindow: {
      startTime: windowStart,
      endTime: currentScan.timestamp,
      scanCount: relevantScans.length + 1
    },
    deltaViolations: violations,
    confidenceReduction,
    flaggedAsSignalDegradation,
    auditLog
  };
}

/**
 * Quick check if a single value change is physiologically plausible
 */
export function isPlausibleChange(
  parameter: string,
  previousValue: number,
  currentValue: number,
  timeDeltaSeconds: number
): boolean {
  const delta = Math.abs(currentValue - previousValue);
  const maxAllowedDelta = getMaxAllowedDelta(parameter, timeDeltaSeconds);
  return delta <= maxAllowedDelta;
}

/**
 * Get recommended wait time before next scan for stability
 */
export function getRecommendedWaitTime(violations: DeltaViolation[]): number {
  if (violations.length === 0) return 0;
  
  // Recommend waiting proportional to the violation severity
  const maxViolationRatio = Math.max(...violations.map(v => v.delta / v.maxAllowedDelta));
  return Math.min(Math.round(maxViolationRatio * 60), 300); // 0-5 minutes
}
