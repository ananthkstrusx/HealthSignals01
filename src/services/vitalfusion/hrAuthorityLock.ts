/**
 * HR Authority Lock Module
 * 
 * OBJECTIVE: Preserve correct raw rPPG-derived heart rate and prevent downstream pipeline corruption.
 * Raw rPPG HR is already accurate; no correction, blending, or re-estimation is allowed after locking.
 * 
 * Placement: Immediately AFTER rPPG extraction and BEFORE any downstream processing nodes.
 */

// ============================================
// TYPES
// ============================================

export interface HRAuthorityLockResult {
  HR_final: number;
  HR_LOCKED: boolean;
  HR_confidence: number;
  signal_quality: number;
  lockTimestamp: number;
}

export interface HRDriftLog {
  nodeId: string;
  originalValue: number;
  driftValue: number;
  correctedTo: number;
  timestamp: number;
}

export interface HRSessionLog {
  sessionId: string;
  HR_rPPG: number;
  HR_final: number;
  HR_LOCKED: boolean;
  signal_quality: number;
  driftViolations: HRDriftLog[];
  timestamp: number;
}

// ============================================
// GLOBAL STATE
// ============================================

let currentLock: HRAuthorityLockResult | null = null;
let sessionLogs: HRSessionLog[] = [];
let currentSessionId: string | null = null;
let currentDriftLogs: HRDriftLog[] = [];

// Maximum allowed drift before correction (5 bpm)
const MAX_DRIFT_BPM = 5;

// Minimum signal quality for lock
const MIN_LOCK_QUALITY = 0.7;

// ============================================
// CORE FUNCTIONS
// ============================================

/**
 * Apply HR Authority Lock immediately after rPPG extraction
 * 
 * @param HR_rPPG - Raw heart rate from rPPG extraction
 * @param signal_quality - Signal quality score (0-1)
 * @returns HRAuthorityLockResult with locked HR value
 */
export function applyHRAuthorityLock(
  HR_rPPG: number,
  signal_quality: number
): HRAuthorityLockResult {
  // Generate session ID if not exists
  if (!currentSessionId) {
    currentSessionId = `hr-session-${Date.now()}`;
    currentDriftLogs = [];
  }

  // Calculate confidence based on signal quality
  const HR_confidence = signal_quality >= MIN_LOCK_QUALITY 
    ? Math.min(0.95, 0.7 + signal_quality * 0.25)
    : Math.min(0.7, 0.4 + signal_quality * 0.3);

  // LOGIC: Lock HR if signal quality is sufficient
  const HR_LOCKED = signal_quality >= MIN_LOCK_QUALITY;
  
  // HR_final is ALWAYS the raw rPPG HR - no modification allowed
  const HR_final = HR_rPPG;

  const result: HRAuthorityLockResult = {
    HR_final,
    HR_LOCKED,
    HR_confidence,
    signal_quality,
    lockTimestamp: Date.now()
  };

  // Store current lock
  currentLock = result;

  console.log('🔒 HR Authority Lock Applied:', {
    HR_rPPG,
    HR_final,
    HR_LOCKED,
    HR_confidence: HR_confidence.toFixed(3),
    signal_quality: signal_quality.toFixed(3)
  });

  return result;
}

/**
 * Pipeline Drift Guard - Wrap EVERY HR-touching downstream node
 * 
 * @param nodeId - Identifier of the processing node
 * @param HR_node_output - Output from the processing node
 * @returns Corrected HR value (original if within tolerance, locked if drift detected)
 */
export function guardHRDrift(nodeId: string, HR_node_output: number): number {
  if (!currentLock) {
    console.warn('⚠️ HR Drift Guard: No lock exists, returning node output');
    return HR_node_output;
  }

  const { HR_final, HR_LOCKED } = currentLock;

  // If locked and drift detected, correct back to locked value
  if (HR_LOCKED && Math.abs(HR_node_output - HR_final) > MAX_DRIFT_BPM) {
    const driftLog: HRDriftLog = {
      nodeId,
      originalValue: HR_final,
      driftValue: HR_node_output,
      correctedTo: HR_final,
      timestamp: Date.now()
    };

    currentDriftLogs.push(driftLog);

    console.warn('🚨 HR DRIFT DETECTED & CORRECTED:', {
      nodeId,
      expectedHR: HR_final,
      attemptedHR: HR_node_output,
      drift: Math.abs(HR_node_output - HR_final).toFixed(1),
      correctedTo: HR_final
    });

    return HR_final;
  }

  return HR_node_output;
}

/**
 * Get the current locked HR value for cross-module enforcement
 * 
 * @returns Current locked HR or null if no lock exists
 */
export function getLockedHR(): HRAuthorityLockResult | null {
  return currentLock;
}

/**
 * Validate HR value against locked value for cross-module integrity
 * 
 * @param moduleId - Module requesting validation (e.g., 'VitalFusion', 'AIBiomarkers', 'TwinSphere')
 * @param HR_value - HR value to validate
 * @returns Object with isValid flag and corrected value if needed
 */
export function validateCrossModuleHR(
  moduleId: string,
  HR_value: number
): { isValid: boolean; correctedValue: number; integrityViolation: boolean } {
  if (!currentLock) {
    return { isValid: true, correctedValue: HR_value, integrityViolation: false };
  }

  const { HR_final, HR_LOCKED } = currentLock;
  const drift = Math.abs(HR_value - HR_final);
  
  if (HR_LOCKED && drift > MAX_DRIFT_BPM) {
    console.error('🛑 INTEGRITY VIOLATION:', {
      module: moduleId,
      lockedHR: HR_final,
      providedHR: HR_value,
      drift: drift.toFixed(1)
    });

    return {
      isValid: false,
      correctedValue: HR_final,
      integrityViolation: true
    };
  }

  return { isValid: true, correctedValue: HR_value, integrityViolation: false };
}

/**
 * Finalize session and create log entry
 */
export function finalizeHRSession(): HRSessionLog | null {
  if (!currentLock || !currentSessionId) {
    return null;
  }

  const sessionLog: HRSessionLog = {
    sessionId: currentSessionId,
    HR_rPPG: currentLock.HR_final,
    HR_final: currentLock.HR_final,
    HR_LOCKED: currentLock.HR_LOCKED,
    signal_quality: currentLock.signal_quality,
    driftViolations: [...currentDriftLogs],
    timestamp: Date.now()
  };

  sessionLogs.push(sessionLog);

  // Keep only last 50 sessions
  if (sessionLogs.length > 50) {
    sessionLogs = sessionLogs.slice(-50);
  }

  console.log('📋 HR Session Finalized:', {
    sessionId: sessionLog.sessionId,
    HR_final: sessionLog.HR_final,
    HR_LOCKED: sessionLog.HR_LOCKED,
    driftViolationCount: sessionLog.driftViolations.length
  });

  // Reset for next session
  currentSessionId = null;
  currentDriftLogs = [];

  return sessionLog;
}

/**
 * Reset HR lock for new scan
 */
export function resetHRLock(): void {
  currentLock = null;
  currentSessionId = null;
  currentDriftLogs = [];
  console.log('🔓 HR Authority Lock Reset');
}

/**
 * Get all session logs for Super User Panel
 */
export function getHRSessionLogs(): HRSessionLog[] {
  return [...sessionLogs];
}

/**
 * Get current session drift logs
 */
export function getCurrentDriftLogs(): HRDriftLog[] {
  return [...currentDriftLogs];
}

/**
 * Check if HR is currently locked
 */
export function isHRLocked(): boolean {
  return currentLock?.HR_LOCKED ?? false;
}

/**
 * Get lock status summary for diagnostics
 */
export function getHRLockStatus(): {
  isLocked: boolean;
  currentHR: number | null;
  confidence: number | null;
  signalQuality: number | null;
  driftViolationsThisSession: number;
} {
  return {
    isLocked: currentLock?.HR_LOCKED ?? false,
    currentHR: currentLock?.HR_final ?? null,
    confidence: currentLock?.HR_confidence ?? null,
    signalQuality: currentLock?.signal_quality ?? null,
    driftViolationsThisSession: currentDriftLogs.length
  };
}

// ============================================
// EXPORTS FOR SUPER USER PANEL
// ============================================

export const HRAuthorityLockAPI = {
  applyLock: applyHRAuthorityLock,
  guardDrift: guardHRDrift,
  getLockedHR,
  validateCrossModule: validateCrossModuleHR,
  finalizeSession: finalizeHRSession,
  resetLock: resetHRLock,
  getSessionLogs: getHRSessionLogs,
  getCurrentDriftLogs,
  isLocked: isHRLocked,
  getStatus: getHRLockStatus,
  MAX_DRIFT_BPM,
  MIN_LOCK_QUALITY
};
