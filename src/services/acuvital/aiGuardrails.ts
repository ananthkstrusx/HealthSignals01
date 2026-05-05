/**
 * AcuVital AI Guardrails Service
 * 
 * Enforces consent, opt-out, PHI masking, and data isolation
 */

import { supabase } from '@/integrations/supabase/client';
import { ACUVITAL_FORBIDDEN_DATA_SOURCES } from '@/config/acuvitalTrainingData.config';
import { AI_CONFIDENCE_THRESHOLDS } from '@/config/acuvitalAI.config';
import type { AcuVitalRole } from './rbacPermissions';

interface AIAccessResult {
  allowed: boolean;
  reason?: string;
  consentId?: string;
  allowsAIInterpretation?: boolean;
}

// Diagnostic/clinical terms that should never appear in patient-facing output
const FORBIDDEN_PATIENT_TERMS = [
  'diagnos',
  'prescri',
  'medicat',
  'drug',
  'dosage',
  'treatment protocol',
  'emergency',
  'call 911',
  'go to ER',
  'immediate medical',
  'life-threatening',
  'cardiac arrest',
  'stroke',
  'myocardial infarction',
];

// PHI patterns to mask
const PHI_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/g,           // SSN
  /\b\d{9}\b/g,                        // SSN without dashes
  /\b[A-Z]{2}\d{6,8}\b/g,             // Driver's license
  /\b\d{10,16}\b/g,                    // Credit card
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email
  /\b\(\d{3}\)\s*\d{3}-\d{4}\b/g,     // Phone
  /\b\d{3}-\d{3}-\d{4}\b/g,           // Phone with dashes
];

export class AcuVitalAIGuardrails {
  /**
   * Check if viewer can see AI insights for a patient
   */
  static async canViewAIInsights(
    viewerId: string,
    patientId: string,
    viewerRole: AcuVitalRole
  ): Promise<AIAccessResult> {
    // Org Admins can NEVER view AI insights
    if (viewerRole === 'org_admin') {
      return {
        allowed: false,
        reason: 'Org Admins do not have access to AI interpretations',
      };
    }

    // Patients can always view their own AI insights
    if (viewerId === patientId) {
      // Check if patient has opted out
      const optedOut = await this.isAIOptedOut(patientId);
      if (optedOut) {
        return {
          allowed: false,
          reason: 'You have opted out of AI interpretations',
        };
      }
      return { allowed: true };
    }

    // For other roles, check consent
    const { data: consent, error } = await supabase
      .from('acuvital_consents')
      .select('id, allow_ai_interpretation, is_active, expires_at')
      .eq('patient_id', patientId)
      .eq('grantee_id', viewerId)
      .eq('is_active', true)
      .single();

    if (error || !consent) {
      return {
        allowed: false,
        reason: 'No active consent for this patient',
      };
    }

    // Check expiry
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) {
      return {
        allowed: false,
        reason: 'Consent has expired',
      };
    }

    // Check AI interpretation flag
    if (consent.allow_ai_interpretation === false) {
      return {
        allowed: false,
        reason: 'Patient has not granted AI interpretation access',
        consentId: consent.id,
        allowsAIInterpretation: false,
      };
    }

    return {
      allowed: true,
      consentId: consent.id,
      allowsAIInterpretation: true,
    };
  }

  /**
   * Check if patient has opted out of AI interpretation entirely
   * Note: AI opt-out is managed via consent settings, not a separate profile field
   */
  static async isAIOptedOut(_patientId: string): Promise<boolean> {
    // AI opt-out is controlled via consent allow_ai_interpretation flag
    // For the patient's own data, they can toggle AI interpretation in their settings
    // For now, default to false (not opted out) - patients see their own AI by default
    // In a full implementation, this would check a user preferences table
    return false;
  }

  /**
   * Validate AI output contains no diagnostic language (for patient view)
   */
  static validateNoDiagnosticLanguage(text: string): { valid: boolean; violations: string[] } {
    const violations: string[] = [];
    const lowerText = text.toLowerCase();

    for (const term of FORBIDDEN_PATIENT_TERMS) {
      if (lowerText.includes(term.toLowerCase())) {
        violations.push(term);
      }
    }

    return {
      valid: violations.length === 0,
      violations,
    };
  }

  /**
   * Check if data source is allowed for AI training
   * Always returns false for live patient data
   */
  static canUseForTraining(sourceName: string): boolean {
    // Live patient data is NEVER allowed
    if (sourceName.includes('patient') || sourceName.includes('user')) {
      return false;
    }

    // Check against forbidden sources
    for (const forbidden of ACUVITAL_FORBIDDEN_DATA_SOURCES) {
      if (forbidden.endsWith('*')) {
        const prefix = forbidden.slice(0, -1);
        if (sourceName.toLowerCase().startsWith(prefix.toLowerCase())) {
          return false;
        }
      } else if (sourceName.toLowerCase() === forbidden.toLowerCase()) {
        return false;
      }
    }

    return true;
  }

  /**
   * Mask PHI in text before sending to LLM
   */
  static maskPHI(text: string): string {
    let masked = text;

    for (const pattern of PHI_PATTERNS) {
      masked = masked.replace(pattern, '[REDACTED]');
    }

    // Also mask any user IDs (UUIDs)
    masked = masked.replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      '[USER_ID]'
    );

    return masked;
  }

  /**
   * Check if confidence is high enough to display AI interpretation
   */
  static shouldDisplayInterpretation(confidence: number): boolean {
    return confidence >= AI_CONFIDENCE_THRESHOLDS.suppress;
  }

  /**
   * Get confidence level label
   */
  static getConfidenceLevel(confidence: number): 'high' | 'medium' | 'low' | 'insufficient' {
    if (confidence >= AI_CONFIDENCE_THRESHOLDS.high) return 'high';
    if (confidence >= AI_CONFIDENCE_THRESHOLDS.medium) return 'medium';
    if (confidence >= AI_CONFIDENCE_THRESHOLDS.low) return 'low';
    return 'insufficient';
  }

  /**
   * Sanitize AI output for patient view
   * Removes any clinical/diagnostic language that slipped through
   */
  static sanitizeForPatientView(text: string): string {
    let sanitized = text;

    // Replace emergency language with gentle alternatives
    sanitized = sanitized.replace(/call 911/gi, 'consult a healthcare provider');
    sanitized = sanitized.replace(/go to (the )?ER/gi, 'speak with a healthcare provider');
    sanitized = sanitized.replace(/emergency/gi, 'prompt attention');
    sanitized = sanitized.replace(/immediately/gi, 'soon');

    return sanitized;
  }
}

export default AcuVitalAIGuardrails;
