/**
 * Audit Service
 * Immutable logging for identity verification events
 * Required for regulatory compliance and security auditing
 */

import { CountryCode, AssuranceLevel, AuditLogEntry } from '@/types/globalIdentity';

// In-memory store for development (use immutable storage in production)
const auditLogs: AuditLogEntry[] = [];

/**
 * Log an authentication attempt initiation
 */
export async function logAuthAttempt(
  sessionId: string,
  countryCode: CountryCode,
  providerName: string,
  metadata?: Record<string, unknown>
): Promise<string> {
  const entry = createLogEntry(
    'auth_initiated',
    sessionId,
    countryCode,
    true,
    undefined,
    providerName,
    undefined,
    metadata
  );
  
  auditLogs.push(entry);
  console.log(`[AuditService] Auth initiated: ${sessionId} (${countryCode})`);
  
  return entry.id;
}

/**
 * Log authentication verification result
 */
export async function logVerificationResult(
  sessionId: string,
  countryCode: CountryCode,
  success: boolean,
  assuranceLevel: AssuranceLevel,
  providerName?: string,
  errorDetails?: string
): Promise<string> {
  const entry = createLogEntry(
    success ? 'auth_completed' : 'auth_failed',
    sessionId,
    countryCode,
    success,
    errorDetails,
    providerName,
    assuranceLevel
  );
  
  auditLogs.push(entry);
  console.log(`[AuditService] Auth ${success ? 'completed' : 'failed'}: ${sessionId} (${assuranceLevel})`);
  
  return entry.id;
}

/**
 * Log consent capture event
 */
export async function logConsentCaptured(
  sessionId: string,
  countryCode: CountryCode,
  consentId: string
): Promise<string> {
  const entry = createLogEntry(
    'consent_captured',
    sessionId,
    countryCode,
    true,
    undefined,
    undefined,
    undefined,
    { consent_id: consentId }
  );
  
  auditLogs.push(entry);
  console.log(`[AuditService] Consent captured: ${consentId}`);
  
  return entry.id;
}

/**
 * Log consent revocation
 */
export async function logConsentRevoked(
  sessionId: string,
  countryCode: CountryCode,
  consentId: string
): Promise<string> {
  const entry = createLogEntry(
    'consent_revoked',
    sessionId,
    countryCode,
    true,
    undefined,
    undefined,
    undefined,
    { consent_id: consentId }
  );
  
  auditLogs.push(entry);
  console.log(`[AuditService] Consent revoked: ${consentId}`);
  
  return entry.id;
}

/**
 * Get audit logs for a session
 */
export async function getSessionLogs(sessionId: string): Promise<AuditLogEntry[]> {
  return auditLogs.filter(log => log.session_id === sessionId);
}

/**
 * Get audit logs for a country within a time range
 */
export async function getCountryLogs(
  countryCode: CountryCode,
  startTime: Date,
  endTime: Date
): Promise<AuditLogEntry[]> {
  return auditLogs.filter(log => 
    log.country_code === countryCode &&
    log.timestamp >= startTime &&
    log.timestamp <= endTime
  );
}

/**
 * Get all logs (for admin/audit purposes)
 */
export async function getAllLogs(): Promise<AuditLogEntry[]> {
  return [...auditLogs];
}

/**
 * Export logs for regulatory submission
 */
export async function exportLogsForAudit(
  startTime: Date,
  endTime: Date,
  countryCode?: CountryCode
): Promise<string> {
  let logs = auditLogs.filter(log => 
    log.timestamp >= startTime && log.timestamp <= endTime
  );
  
  if (countryCode) {
    logs = logs.filter(log => log.country_code === countryCode);
  }

  // Return as JSON (in production, might be formatted for specific regulator)
  return JSON.stringify(logs, null, 2);
}

/**
 * Create a log entry with all required fields
 */
function createLogEntry(
  eventType: AuditLogEntry['event_type'],
  sessionId: string,
  countryCode: CountryCode,
  success: boolean,
  errorDetails?: string,
  providerName?: string,
  assuranceLevel?: AssuranceLevel,
  metadata?: Record<string, unknown>
): AuditLogEntry {
  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date(),
    event_type: eventType,
    session_id: sessionId,
    country_code: countryCode,
    provider_name: providerName,
    assurance_level: assuranceLevel,
    success,
    error_details: errorDetails,
    metadata
  };
}

// Export as object for convenience
export const AuditService = {
  logAuthAttempt,
  logVerificationResult,
  logConsentCaptured,
  logConsentRevoked,
  getSessionLogs,
  getCountryLogs,
  getAllLogs,
  exportLogsForAudit
};
