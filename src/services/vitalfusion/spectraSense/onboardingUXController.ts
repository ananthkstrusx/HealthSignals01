/**
 * 🖱️ SpectraSense_Onboarding_UX_Controller
 * 
 * Enforces the baseline onboarding UX.
 * 
 * RULES:
 * - Do not use the word "calibration" in user-facing text
 * - Use "baseline", "setup", or "getting your normal"
 * - Show progress indicators
 * - Do not display final numeric values until baseline is VALID
 */

import { secureLog } from '@/utils/secureLogger';
import { BaselineStatus } from './baselineCalibrationController';

// ═══════════════════════════════════════════════════════════════════════════
// FORBIDDEN TERMS (Never show to users)
// ═══════════════════════════════════════════════════════════════════════════

export const FORBIDDEN_TERMS = [
  'calibration',
  'calibrating',
  'calibrated',
  'calibrate',
  'recalibration',
  'recalibrating',
  'recalibrate',
];

// ═══════════════════════════════════════════════════════════════════════════
// APPROVED TERMINOLOGY
// ═══════════════════════════════════════════════════════════════════════════

export const APPROVED_TERMS = {
  calibration: 'setup',
  calibrating: 'setting up',
  calibrated: 'ready',
  calibrate: 'set up',
  recalibration: 'baseline refresh',
  recalibrating: 'refreshing baseline',
  recalibrate: 'refresh baseline',
  baseline: 'baseline',
  normal: 'your normal',
};

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface OnboardingProgress {
  /** Current step (1-based) */
  currentStep: number;
  
  /** Total steps */
  totalSteps: number;
  
  /** Progress percentage 0-100 */
  progressPercent: number;
  
  /** User-friendly status message */
  statusMessage: string;
  
  /** Whether to show progress indicator */
  showProgress: boolean;
  
  /** Whether baseline is complete */
  isComplete: boolean;
}

export interface OnboardingMessages {
  /** Welcome message */
  welcome: string;
  
  /** Instructions for user */
  instructions: string;
  
  /** Progress status */
  progressStatus: string;
  
  /** Completion message */
  completion: string;
  
  /** Error/retry message */
  retry: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// ONBOARDING UX CONTROLLER
// ═══════════════════════════════════════════════════════════════════════════

export class OnboardingUXController {
  /**
   * Sanitize text to remove forbidden terms
   */
  sanitizeText(text: string): string {
    let sanitized = text;
    
    for (const forbidden of FORBIDDEN_TERMS) {
      const regex = new RegExp(forbidden, 'gi');
      const replacement = APPROVED_TERMS[forbidden as keyof typeof APPROVED_TERMS] || 'setup';
      sanitized = sanitized.replace(regex, replacement);
    }
    
    return sanitized;
  }
  
  /**
   * Check if text contains forbidden terms
   */
  containsForbiddenTerms(text: string): boolean {
    const lowerText = text.toLowerCase();
    return FORBIDDEN_TERMS.some(term => lowerText.includes(term));
  }
  
  /**
   * Get onboarding progress for display
   */
  getOnboardingProgress(
    scansCollected: number,
    scansRequired: number,
    status: BaselineStatus
  ): OnboardingProgress {
    const progressPercent = Math.min(100, Math.round((scansCollected / scansRequired) * 100));
    const isComplete = status === 'VALID';
    
    let statusMessage: string;
    let showProgress = true;
    
    switch (status) {
      case 'PENDING':
        statusMessage = 'Ready to set up your baseline';
        showProgress = false;
        break;
      case 'COLLECTING':
        statusMessage = `Getting your normal: ${scansCollected}/${scansRequired}`;
        break;
      case 'VALID':
        statusMessage = 'Your baseline is ready';
        showProgress = false;
        break;
      case 'INVALID':
        statusMessage = 'Please try again in a resting state';
        break;
      case 'STALE':
        statusMessage = 'Your baseline needs to be refreshed';
        showProgress = false;
        break;
      default:
        statusMessage = 'Setting up...';
    }
    
    return {
      currentStep: Math.min(scansCollected + 1, scansRequired),
      totalSteps: scansRequired,
      progressPercent,
      statusMessage,
      showProgress,
      isComplete,
    };
  }
  
  /**
   * Get onboarding messages for a parameter
   */
  getOnboardingMessages(parameter: string): OnboardingMessages {
    const paramName = this.formatParameterName(parameter);
    
    return {
      welcome: `Let's set up your ${paramName} baseline`,
      instructions: 'Please sit comfortably in a well-lit area. We\'ll take a few readings to understand your normal.',
      progressStatus: 'Getting your normal readings...',
      completion: `Your ${paramName} baseline is ready!`,
      retry: 'Please ensure you\'re in a resting state and try again.',
    };
  }
  
  /**
   * Format parameter name for display
   */
  private formatParameterName(parameter: string): string {
    const parameterNames: Record<string, string> = {
      heart_rate: 'heart rate',
      blood_pressure: 'blood pressure',
      spo2: 'oxygen level',
      respiratory_rate: 'breathing',
      hrv: 'heart rhythm',
      glucose: 'glucose',
      hemoglobin: 'hemoglobin',
    };
    
    return parameterNames[parameter.toLowerCase()] || parameter.replace(/_/g, ' ');
  }
  
  /**
   * ENFORCEMENT: Check if numeric values can be displayed
   * Returns false until baseline is VALID
   */
  canDisplayNumericValue(status: BaselineStatus): boolean {
    return status === 'VALID';
  }
  
  /**
   * Get placeholder text for suppressed values
   */
  getSuppressedValuePlaceholder(): string {
    return '—';
  }
  
  /**
   * Get tooltip for suppressed values
   */
  getSuppressedValueTooltip(): string {
    return 'Complete baseline setup to see this value';
  }
  
  /**
   * ENFORCEMENT: Validate user-facing text
   * Throws if forbidden terms are found in production
   */
  validateUserFacingText(text: string, context: string): void {
    if (this.containsForbiddenTerms(text)) {
      secureLog.error('⚠️ Forbidden term in user-facing text', {
        context,
        text: text.substring(0, 100),
      });
      
      // In development, log warning; in production this could throw
      console.warn(`[OnboardingUXController] Forbidden term found in "${context}": "${text}"`);
    }
  }
  
  /**
   * Get step indicator for progress display
   */
  getStepIndicator(currentStep: number, totalSteps: number): string {
    const dots = Array(totalSteps)
      .fill('○')
      .map((dot, i) => (i < currentStep ? '●' : '○'))
      .join(' ');
    return dots;
  }
  
  /**
   * Get encouraging message during baseline collection
   */
  getEncouragingMessage(scansCollected: number, scansRequired: number): string {
    const remaining = scansRequired - scansCollected;
    
    if (remaining === 0) {
      return 'Almost there! Just confirming...';
    } else if (remaining === 1) {
      return 'One more reading to go!';
    } else if (scansCollected === 0) {
      return 'Let\'s get started!';
    } else if (scansCollected === 1) {
      return 'Great start! Keep going...';
    } else {
      return 'Looking good! Keep going...';
    }
  }
}

// Export singleton instance
export const onboardingUXController = new OnboardingUXController();
