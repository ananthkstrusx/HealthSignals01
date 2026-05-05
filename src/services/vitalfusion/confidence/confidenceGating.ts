/**
 * Module 8: Confidence Gating & User Guidance
 * 
 * If confidence < threshold:
 *   - Downgrade classification
 *   - Show scan improvement guidance
 * 
 * Never hide values
 * Never claim diagnosis
 */

import type { ConfidenceGatingResult, FinalConfidenceScore } from './types';

// Classification thresholds
const CONFIDENCE_THRESHOLDS = {
  high: 75,      // Above this: full classification shown
  moderate: 50,  // Above this: classification with moderate disclaimer
  low: 30        // Below this: classification significantly downgraded
};

// Classification downgrade mappings
const DOWNGRADE_MAP: Record<string, string> = {
  'Normal': 'Likely Normal',
  'Elevated': 'Possibly Elevated',
  'High': 'Possibly High',
  'Low': 'Possibly Low',
  'Critical': 'Possibly Abnormal',
  'Optimal': 'Likely Optimal',
  'Borderline': 'Possibly Borderline'
};

/**
 * Apply confidence gating to classification
 */
export function applyConfidenceGating(
  originalClassification: string,
  finalConfidence: FinalConfidenceScore,
  parameterType: 'vital' | 'biomarker'
): ConfidenceGatingResult {
  const gated = finalConfidence.score < CONFIDENCE_THRESHOLDS.moderate;
  const guidanceMessages: string[] = [];
  const scanImprovementSuggestions: string[] = [];

  // Determine adjusted classification
  let adjustedClassification = originalClassification;
  
  if (finalConfidence.score < CONFIDENCE_THRESHOLDS.low) {
    // Significant downgrade
    adjustedClassification = DOWNGRADE_MAP[originalClassification] || `Uncertain (${originalClassification})`;
    guidanceMessages.push('Confidence is below recommended threshold. Results should be verified.');
  } else if (finalConfidence.score < CONFIDENCE_THRESHOLDS.moderate) {
    // Moderate downgrade
    adjustedClassification = DOWNGRADE_MAP[originalClassification] || originalClassification;
    guidanceMessages.push('Results have moderate confidence. Consider rescanning for verification.');
  }

  // Generate scan improvement suggestions based on component scores
  if (finalConfidence.components.sqc < 0.6) {
    scanImprovementSuggestions.push('Improve lighting conditions for better signal quality.');
    scanImprovementSuggestions.push('Ensure face is well-lit and centered in frame.');
  }

  if (finalConfidence.components.tsi < 0.6) {
    scanImprovementSuggestions.push('Remain still during the scan to improve temporal stability.');
    scanImprovementSuggestions.push('Avoid talking or moving during measurement.');
  }

  if (finalConfidence.components.pcs < 0.7) {
    scanImprovementSuggestions.push('Unusual vital sign patterns detected. Consider rescanning after resting.');
  }

  if (finalConfidence.components.cas < 0.5) {
    scanImprovementSuggestions.push('Results may vary due to time of day. Consider your typical schedule.');
  }

  if (finalConfidence.components.bss < 0.5 && parameterType === 'biomarker') {
    scanImprovementSuggestions.push('More scans over time will improve biomarker tracking accuracy.');
  }

  return {
    gated,
    originalClassification,
    adjustedClassification,
    guidanceMessages,
    scanImprovementSuggestions,
    displayValue: true // Never hide values
  };
}

/**
 * Get non-diagnostic disclaimer based on confidence level
 */
export function getNonDiagnosticDisclaimer(confidenceLevel: 'high' | 'moderate' | 'low'): string {
  const baseDisclaimer = 'These estimates are for wellness monitoring only and are not intended for medical diagnosis, treatment, or clinical decision-making.';
  
  if (confidenceLevel === 'low') {
    return `${baseDisclaimer} Due to lower confidence in this reading, we recommend rescanning under better conditions or consulting a healthcare provider for clinical measurements.`;
  } else if (confidenceLevel === 'moderate') {
    return `${baseDisclaimer} For clinical decisions, always consult a healthcare professional with laboratory-grade measurements.`;
  }
  
  return baseDisclaimer;
}

/**
 * Format output for display
 */
export interface FormattedOutput {
  value: number | string;
  unit: string;
  classification: string;
  confidence: number;
  confidenceLevel: 'high' | 'moderate' | 'low';
  disclaimer: string;
  guidance: string[];
}

export function formatParameterOutput(
  value: number,
  unit: string,
  classification: string,
  finalConfidence: FinalConfidenceScore,
  parameterType: 'vital' | 'biomarker'
): FormattedOutput {
  const gating = applyConfidenceGating(classification, finalConfidence, parameterType);
  const disclaimer = getNonDiagnosticDisclaimer(finalConfidence.confidenceLevel);

  return {
    value,
    unit,
    classification: gating.adjustedClassification,
    confidence: finalConfidence.score,
    confidenceLevel: finalConfidence.confidenceLevel,
    disclaimer,
    guidance: [...gating.guidanceMessages, ...gating.scanImprovementSuggestions]
  };
}

/**
 * Generate user-friendly confidence indicator
 */
export function getConfidenceIndicator(score: number): {
  level: 'high' | 'moderate' | 'low';
  color: string;
  icon: string;
  label: string;
} {
  if (score >= CONFIDENCE_THRESHOLDS.high) {
    return { level: 'high', color: 'green', icon: '✓', label: 'High Confidence' };
  } else if (score >= CONFIDENCE_THRESHOLDS.moderate) {
    return { level: 'moderate', color: 'yellow', icon: '○', label: 'Moderate Confidence' };
  } else {
    return { level: 'low', color: 'orange', icon: '!', label: 'Lower Confidence' };
  }
}
