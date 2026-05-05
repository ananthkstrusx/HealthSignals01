/**
 * QA Twin™ Audit Service
 * 
 * Every Test Intent Card must be:
 * - Logged immutably
 * - Time-stamped
 * - Associated with execution outcome
 * - Available for QA Twin™ audit review
 */

import { 
  TestIntentCard, 
  ExecutableTestGraph, 
  TestExecutionResult,
  QATwinAuditEntry
} from '@/types/qaTwinTypes';

// In-memory audit log (for demo - in production, integrate with existing security_audit_log table)
const auditLog: QATwinAuditEntry[] = [];

export interface AuditLogOptions {
  userId: string;
  action: QATwinAuditEntry['action'];
  intentCard?: TestIntentCard;
  testGraph?: ExecutableTestGraph;
  result?: TestExecutionResult;
  details?: Record<string, unknown>;
}

/**
 * Log an audit entry for QA Twin operations
 * All entries are immutable and time-stamped
 */
export async function logAuditEntry(options: AuditLogOptions): Promise<string | null> {
  const id = crypto.randomUUID();
  
  const entry: QATwinAuditEntry = {
    id,
    timestamp: new Date().toISOString(),
    userId: options.userId,
    action: options.action,
    intentCardId: options.intentCard?.id,
    testGraphId: options.testGraph?.id,
    resultId: options.result?.id,
    details: {
      ...options.details,
      intentCard: options.intentCard ? sanitizeForAudit(options.intentCard) : undefined,
      testGraph: options.testGraph ? { 
        id: options.testGraph.id, 
        nodeCount: options.testGraph.nodes.length,
        assertionCount: options.testGraph.assertions.length
      } : undefined,
      result: options.result ? {
        status: options.result.status,
        durationMs: options.result.durationMs,
        assertionsPassed: options.result.assertionResults.filter(a => a.passed).length,
        assertionsFailed: options.result.assertionResults.filter(a => !a.passed).length
      } : undefined
    },
    outcome: determineOutcome(options)
  };
  
  // Store in memory (immutable)
  auditLog.push(Object.freeze(entry) as QATwinAuditEntry);
  
  // Also log to console for debugging
  console.log('[QATwinAudit]', entry.action, entry.id, entry.outcome);
  
  return id;
}

/**
 * Log creation of a Test Intent Card
 */
export async function logIntentCreation(
  userId: string, 
  intentCard: TestIntentCard,
  source: 'nlp' | 'template' | 'manual'
): Promise<string | null> {
  return logAuditEntry({
    userId,
    action: 'create_intent',
    intentCard,
    details: { source, isComplete: intentCard.isComplete, missingFields: intentCard.missingFields }
  });
}

/**
 * Log confirmation of a Test Intent Card
 */
export async function logIntentConfirmation(
  userId: string,
  intentCard: TestIntentCard
): Promise<string | null> {
  return logAuditEntry({
    userId,
    action: 'confirm_intent',
    intentCard,
    details: { confirmedAt: new Date().toISOString() }
  });
}

/**
 * Log test execution start
 */
export async function logTestExecution(
  userId: string,
  intentCard: TestIntentCard,
  testGraph: ExecutableTestGraph
): Promise<string | null> {
  return logAuditEntry({
    userId,
    action: 'execute_test',
    intentCard,
    testGraph,
    details: { estimatedDurationMs: testGraph.estimatedDurationMs, environment: intentCard.where.environment }
  });
}

/**
 * Log test completion
 */
export async function logTestCompletion(
  userId: string,
  intentCard: TestIntentCard,
  testGraph: ExecutableTestGraph,
  result: TestExecutionResult
): Promise<string | null> {
  const action = result.status === 'passed' ? 'complete_test' : 
                 result.status === 'blocked' ? 'block_test' : 'fail_test';
  
  return logAuditEntry({ userId, action, intentCard, testGraph, result });
}

/**
 * Log test being blocked
 */
export async function logTestBlocked(
  userId: string,
  intentCard: TestIntentCard,
  reason: string
): Promise<string | null> {
  return logAuditEntry({
    userId,
    action: 'block_test',
    intentCard,
    details: { blockingReason: reason, status: 'blocked' }
  });
}

/**
 * Retrieve audit history for a specific intent card
 */
export async function getAuditHistory(intentCardId: string): Promise<QATwinAuditEntry[]> {
  return auditLog.filter(e => e.intentCardId === intentCardId);
}

/**
 * Retrieve all audit entries for a user
 */
export async function getUserAuditLog(userId: string, limit: number = 100): Promise<QATwinAuditEntry[]> {
  return auditLog.filter(e => e.userId === userId).slice(-limit);
}

/**
 * Sanitize intent card for audit logging
 */
function sanitizeForAudit(intentCard: TestIntentCard): Partial<TestIntentCard> {
  return {
    id: intentCard.id,
    what: intentCard.what,
    when: intentCard.when,
    where: intentCard.where,
    expected: intentCard.expected,
    forbidden: intentCard.forbidden,
    confidence: intentCard.confidence,
    severity: intentCard.severity,
    isComplete: intentCard.isComplete,
    status: intentCard.status,
    createdAt: intentCard.createdAt
  };
}

/**
 * Determine outcome from audit options
 */
function determineOutcome(options: AuditLogOptions): QATwinAuditEntry['outcome'] {
  if (options.result) {
    if (options.result.status === 'passed') return 'success';
    if (options.result.status === 'blocked') return 'blocked';
    return 'failure';
  }
  if (options.intentCard?.status === 'blocked') return 'blocked';
  if (options.intentCard?.isComplete) return 'success';
  return undefined;
}

/**
 * Export full audit log
 */
export function exportAuditLog(): QATwinAuditEntry[] {
  return [...auditLog];
}
