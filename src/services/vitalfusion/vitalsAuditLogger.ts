/**
 * Vitals Audit Logger (VitalFusion AI)
 * Audit logging for rejected/suppressed vitals
 * 
 * Logs all rejected or suppressed vitals with reason codes
 * Alerts super-users for critical violations
 */

export interface VitalAuditLog {
  timestamp: string;
  vital_type: 'hr' | 'spo2' | 'bp' | 'rr' | 'temp';
  original_value: number | null;
  displayed_value: string;
  suppressed: boolean;
  suppression_reason?: string;
  confidence: number;
  motion_context: string;
  source_type: string;
  validation_checks_passed: string[];
  validation_checks_failed: string[];
}

export interface VitalViolationAlert {
  timestamp: string;
  violation_type: 'spo2_without_sensor' | 'resting_hr_during_motion' | 'artifact_detected' | 'implausible_value';
  message: string;
  vital_type: string;
  value: number | null;
  context: Record<string, any>;
}

// Audit buffer for super-user panel
const auditBuffer: VitalAuditLog[] = [];
const MAX_AUDIT_BUFFER_SIZE = 500;

// Violation alerts buffer
const violationAlerts: VitalViolationAlert[] = [];
const MAX_ALERTS_SIZE = 100;

// Callbacks for super-user alerts
type AlertCallback = (alert: VitalViolationAlert) => void;
const alertCallbacks: AlertCallback[] = [];

/**
 * Log a vital rejection/suppression
 */
export function logVitalRejection(
  vitalType: 'hr' | 'spo2' | 'bp' | 'rr' | 'temp',
  originalValue: number | null,
  reason: string,
  context: {
    confidence?: number;
    motionContext?: string;
    sourceType?: string;
    sensorSource?: boolean;
    labeledAs?: string;
    validationChecksPassed?: string[];
    validationChecksFailed?: string[];
  }
): void {
  const log: VitalAuditLog = {
    timestamp: new Date().toISOString(),
    vital_type: vitalType,
    original_value: originalValue,
    displayed_value: 'Unavailable',
    suppressed: true,
    suppression_reason: reason,
    confidence: context.confidence ?? 0,
    motion_context: context.motionContext ?? 'unknown',
    source_type: context.sourceType ?? 'unknown',
    validation_checks_passed: context.validationChecksPassed ?? [],
    validation_checks_failed: context.validationChecksFailed ?? [reason],
  };

  auditBuffer.push(log);

  // Trim buffer if too large
  while (auditBuffer.length > MAX_AUDIT_BUFFER_SIZE) {
    auditBuffer.shift();
  }

  // Check for critical violations
  checkForCriticalViolation(vitalType, originalValue, context, reason);

  console.log(`📋 VitalAudit [${vitalType}]: Rejected ${originalValue} - ${reason}`);
}

/**
 * Log a valid vital reading
 */
export function logVitalAccepted(
  vitalType: 'hr' | 'spo2' | 'bp' | 'rr' | 'temp',
  value: number,
  context: {
    confidence?: number;
    motionContext?: string;
    sourceType?: string;
    validationChecksPassed?: string[];
  }
): void {
  const log: VitalAuditLog = {
    timestamp: new Date().toISOString(),
    vital_type: vitalType,
    original_value: value,
    displayed_value: String(value),
    suppressed: false,
    confidence: context.confidence ?? 0.8,
    motion_context: context.motionContext ?? 'unknown',
    source_type: context.sourceType ?? 'derived',
    validation_checks_passed: context.validationChecksPassed ?? ['within_range', 'confidence_threshold'],
    validation_checks_failed: [],
  };

  auditBuffer.push(log);

  // Trim buffer
  while (auditBuffer.length > MAX_AUDIT_BUFFER_SIZE) {
    auditBuffer.shift();
  }
}

/**
 * Check for critical violations and alert super-users
 */
function checkForCriticalViolation(
  vitalType: string,
  value: number | null,
  context: Record<string, any>,
  reason: string
): void {
  // SpO2 without sensor source
  if (vitalType === 'spo2' && !context.sensorSource && value !== null) {
    createViolationAlert('spo2_without_sensor', 
      `SpO₂ value ${value}% appeared without verified sensor source`,
      vitalType, value, context
    );
  }

  // Resting HR during motion
  if (vitalType === 'hr' && context.motionContext === 'active' && context.labeledAs === 'resting') {
    createViolationAlert('resting_hr_during_motion',
      `Resting HR derived during active motion state`,
      vitalType, value, context
    );
  }

  // 85% SpO2 artifact
  if (vitalType === 'spo2' && (value === 85 || value === 0.85)) {
    createViolationAlert('artifact_detected',
      `SpO₂ 85% artifact detected - prohibited default value`,
      vitalType, value, context
    );
  }

  // Implausible values
  if (vitalType === 'hr' && value !== null && (value < 35 || value > 190)) {
    createViolationAlert('implausible_value',
      `HR ${value} bpm is outside physiological range`,
      vitalType, value, context
    );
  }
}

/**
 * Create and emit a violation alert
 */
function createViolationAlert(
  violationType: VitalViolationAlert['violation_type'],
  message: string,
  vitalType: string,
  value: number | null,
  context: Record<string, any>
): void {
  const alert: VitalViolationAlert = {
    timestamp: new Date().toISOString(),
    violation_type: violationType,
    message,
    vital_type: vitalType,
    value,
    context,
  };

  violationAlerts.push(alert);

  // Trim alerts buffer
  while (violationAlerts.length > MAX_ALERTS_SIZE) {
    violationAlerts.shift();
  }

  // Notify registered callbacks (super-user alerts)
  alertCallbacks.forEach(callback => {
    try {
      callback(alert);
    } catch (err) {
      console.error('Alert callback error:', err);
    }
  });

  console.warn(`🚨 VitalViolation [${violationType}]: ${message}`);
}

/**
 * Register callback for super-user alerts
 */
export function onViolationAlert(callback: AlertCallback): () => void {
  alertCallbacks.push(callback);
  return () => {
    const index = alertCallbacks.indexOf(callback);
    if (index >= 0) alertCallbacks.splice(index, 1);
  };
}

/**
 * Get audit logs for governance panel
 */
export function getAuditLogs(): VitalAuditLog[] {
  return [...auditBuffer];
}

/**
 * Get recent violation alerts
 */
export function getViolationAlerts(): VitalViolationAlert[] {
  return [...violationAlerts];
}

/**
 * Get audit statistics
 */
export function getAuditStats(): {
  totalLogs: number;
  suppressedCount: number;
  acceptedCount: number;
  byVitalType: Record<string, { accepted: number; suppressed: number }>;
  violationCount: number;
} {
  const byVitalType: Record<string, { accepted: number; suppressed: number }> = {};
  let suppressedCount = 0;
  let acceptedCount = 0;

  for (const log of auditBuffer) {
    if (!byVitalType[log.vital_type]) {
      byVitalType[log.vital_type] = { accepted: 0, suppressed: 0 };
    }

    if (log.suppressed) {
      suppressedCount++;
      byVitalType[log.vital_type].suppressed++;
    } else {
      acceptedCount++;
      byVitalType[log.vital_type].accepted++;
    }
  }

  return {
    totalLogs: auditBuffer.length,
    suppressedCount,
    acceptedCount,
    byVitalType,
    violationCount: violationAlerts.length,
  };
}

/**
 * Clear audit logs
 */
export function clearAuditLogs(): void {
  auditBuffer.length = 0;
  violationAlerts.length = 0;
}

/**
 * Log hydration execution with flags
 * Required for audit trail per VitalFusion AI specification
 */
export function logHydrationExecution(
  status: 'available' | 'unavailable' | 'contextual_only',
  context: {
    hrUsed: boolean;
    spo2Used: boolean;
    reason?: string;
    usedInferred: boolean;
  }
): void {
  const log = {
    timestamp: new Date().toISOString(),
    hydration_status: status,
    hr_used: context.hrUsed,
    spo2_used: context.spo2Used,
    reason: context.reason,
    used_inferred: context.usedInferred,
  };

  // Log to console for audit trail
  console.log(`📋 HydrationAudit: Status=${status}, HR_used=${context.hrUsed}, SpO2_used=${context.spo2Used}${context.reason ? `, Reason: ${context.reason}` : ''}`);

  // Check for violation: hydration running with inferred vitals
  if (context.usedInferred) {
    createHydrationViolationAlert(status, context);
  }
}

/**
 * Create alert for hydration running with inferred vitals
 */
function createHydrationViolationAlert(
  status: string,
  context: Record<string, any>
): void {
  console.warn(`🚨 HYDRATION VIOLATION: Hydration computed with inferred vitals - Status: ${status}`);
  
  // This would trigger super-user alert in production
  violationAlerts.push({
    timestamp: new Date().toISOString(),
    violation_type: 'artifact_detected',
    message: `Hydration computed using inferred vitals (violation of VitalFusion AI spec)`,
    vital_type: 'hydration',
    value: null,
    context,
  });

  // Trim alerts buffer
  while (violationAlerts.length > MAX_ALERTS_SIZE) {
    violationAlerts.shift();
  }
}
