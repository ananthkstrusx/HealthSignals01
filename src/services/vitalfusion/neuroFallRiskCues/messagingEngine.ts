/**
 * Messaging Engine
 * id: neuro.fall_risk.messaging
 * 
 * Generates safe, non-alarming messages for staff and users.
 * 
 * CONSTRAINTS:
 * - no_alarm_language
 * - consent_required_for_alerts
 */

import type { FallRiskBand, FallRiskMessaging } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════

export const FALL_RISK_MESSAGES = {
  staff: {
    LOW: 'Movement patterns within normal range.',
    MODERATE: 'Moderate changes in movement stability observed over time.',
    HIGH: 'Increased fall risk observed due to changes in movement stability over time.',
  },
  user: {
    LOW: 'Your movement patterns look stable.',
    MODERATE: 'We noticed some changes in movement patterns. Please take care.',
    HIGH: 'We noticed changes in movement patterns. Please take care.',
  },
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGING FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get messaging for a risk band
 */
export function getMessaging(
  riskBand: FallRiskBand,
  consentGiven: boolean
): FallRiskMessaging {
  const staffMessage = FALL_RISK_MESSAGES.staff[riskBand];
  
  // Only show user message if consent given
  const userMessage = consentGiven ? FALL_RISK_MESSAGES.user[riskBand] : '';
  
  // Consent required for anything above LOW
  const consentRequired = riskBand !== 'LOW';
  
  console.log(`[${FALL_RISK_GOVERNOR_IDS.MESSAGING}] Generated messaging for ${riskBand} (consent=${consentGiven})`);
  
  return {
    staffMessage,
    userMessage,
    consentRequired,
  };
}

/**
 * Get contextual staff message with additional details
 */
export function getDetailedStaffMessage(
  riskBand: FallRiskBand,
  directionOfChange: 'improving' | 'stable' | 'declining',
  observationDays: number
): string {
  const baseMessage = FALL_RISK_MESSAGES.staff[riskBand];
  
  let context = '';
  if (observationDays > 0) {
    context = ` Based on ${observationDays} days of observations.`;
  }
  
  let trend = '';
  if (directionOfChange === 'improving') {
    trend = ' Patterns show improvement.';
  } else if (directionOfChange === 'declining') {
    trend = ' Patterns show decline over time.';
  }
  
  return `${baseMessage}${context}${trend}`;
}

/**
 * Get contextual user message with additional support
 */
export function getDetailedUserMessage(
  riskBand: FallRiskBand,
  directionOfChange: 'improving' | 'stable' | 'declining',
  consentGiven: boolean
): string {
  if (!consentGiven) {
    return '';
  }
  
  const baseMessage = FALL_RISK_MESSAGES.user[riskBand];
  
  // Add supportive context without alarm language
  if (riskBand === 'HIGH' || riskBand === 'MODERATE') {
    return `${baseMessage} Consider discussing with your care team.`;
  }
  
  if (directionOfChange === 'improving') {
    return `${baseMessage} Keep up the good work!`;
  }
  
  return baseMessage;
}

/**
 * Validate message contains no forbidden alarm terms
 */
export function validateMessageSafety(message: string): boolean {
  const FORBIDDEN_ALARM_TERMS = [
    'emergency',
    'urgent',
    'danger',
    'alert',
    'warning',
    'critical',
    'immediate',
    'falling',
    'fell',
    'fallen',
    'diagnosis',
    'disease',
  ];
  
  const lowerMessage = message.toLowerCase();
  const hasAlarm = FORBIDDEN_ALARM_TERMS.some(term => lowerMessage.includes(term));
  
  if (hasAlarm) {
    console.warn(`[${FALL_RISK_GOVERNOR_IDS.MESSAGING}] Message contains forbidden alarm term`);
  }
  
  return !hasAlarm;
}
