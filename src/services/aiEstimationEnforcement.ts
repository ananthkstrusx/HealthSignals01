/**
 * AI Estimation Enforcement Service
 * Platform-wide validation and compliance checking for AI outputs
 */

import { 
  AIEstimationData, 
  AIEstimationValidation, 
  FORBIDDEN_DIAGNOSTIC_PHRASES,
  AIClassification
} from '@/types/aiEstimation';

/**
 * Validate AI estimation data against platform rules
 */
export function validateAIEstimation(data: Partial<AIEstimationData>): AIEstimationValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Rule 1: Classification is REQUIRED
  if (!data.classification) {
    errors.push('Classification is required for all AI estimations');
  } else if (!isValidClassification(data.classification)) {
    errors.push(`Invalid classification: ${data.classification}. Must be low/normal/moderate/high`);
  }

  // Rule 2: Confidence score is REQUIRED
  if (data.confidence === undefined || data.confidence === null) {
    errors.push('Confidence score is required for all AI estimations');
  } else if (data.confidence < 0 || data.confidence > 1) {
    errors.push('Confidence score must be between 0 and 1');
  }

  // Rule 3: Parameter name is REQUIRED
  if (!data.parameter || data.parameter.trim() === '') {
    errors.push('Parameter name is required');
  }

  // Rule 4: Value must be a valid number
  if (data.value === undefined || data.value === null || isNaN(data.value)) {
    errors.push('Numeric value is required and must be a valid number');
  }

  // Rule 5: Unit is REQUIRED
  if (!data.unit || data.unit.trim() === '') {
    errors.push('Unit of measurement is required');
  }

  // Warnings for optional but recommended fields
  if (!data.trend) {
    warnings.push('Trend data is recommended for user context');
  }

  if (!data.baseline) {
    warnings.push('Baseline comparison is recommended for user context');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Check if text contains forbidden diagnostic language
 */
export function containsDiagnosticLanguage(text: string): boolean {
  const lowerText = text.toLowerCase();
  return FORBIDDEN_DIAGNOSTIC_PHRASES.some(phrase => lowerText.includes(phrase));
}

/**
 * Validate that displayed text doesn't contain diagnostic claims
 */
export function validateDisplayText(text: string): { isValid: boolean; violations: string[] } {
  const violations: string[] = [];
  const lowerText = text.toLowerCase();

  FORBIDDEN_DIAGNOSTIC_PHRASES.forEach(phrase => {
    if (lowerText.includes(phrase)) {
      violations.push(`Forbidden diagnostic language detected: "${phrase}"`);
    }
  });

  return {
    isValid: violations.length === 0,
    violations
  };
}

/**
 * Format estimation label according to platform standards
 */
export function formatEstimationLabel(parameter: string): string {
  return `Estimated ${parameter} (AI Indicator)`;
}

/**
 * Format value for user alerts (classification + trend only, no raw numbers)
 */
export function formatUserAlert(data: AIEstimationData): string {
  const classificationText = getClassificationDisplayText(data.classification);
  const trendText = data.trend ? getTrendDisplayText(data.trend) : '';
  
  return `${data.parameter}: ${classificationText}${trendText ? ` - ${trendText}` : ''}`;
}

/**
 * Get display text for classification
 */
export function getClassificationDisplayText(classification: AIClassification): string {
  const map: Record<AIClassification, string> = {
    low: 'Low',
    normal: 'Normal',
    moderate: 'Moderate',
    high: 'High'
  };
  return map[classification] || 'Unknown';
}

/**
 * Get display text for trend
 */
export function getTrendDisplayText(trend: string): string {
  const map: Record<string, string> = {
    improving: 'Improving',
    stable: 'Stable',
    declining: 'Declining',
    insufficient_data: 'Insufficient data for trend'
  };
  return map[trend] || '';
}

/**
 * Get color class for classification (using semantic tokens)
 */
export function getClassificationColor(classification: AIClassification): string {
  const map: Record<AIClassification, string> = {
    low: 'text-blue-500',
    normal: 'text-green-500',
    moderate: 'text-amber-500',
    high: 'text-red-500'
  };
  return map[classification] || 'text-muted-foreground';
}

/**
 * Get background color class for classification
 */
export function getClassificationBgColor(classification: AIClassification): string {
  const map: Record<AIClassification, string> = {
    low: 'bg-blue-500/10',
    normal: 'bg-green-500/10',
    moderate: 'bg-amber-500/10',
    high: 'bg-red-500/10'
  };
  return map[classification] || 'bg-muted';
}

/**
 * Get trend icon name
 */
export function getTrendIcon(trend: string): 'TrendingUp' | 'TrendingDown' | 'Minus' | 'HelpCircle' {
  const map: Record<string, 'TrendingUp' | 'TrendingDown' | 'Minus' | 'HelpCircle'> = {
    improving: 'TrendingUp',
    stable: 'Minus',
    declining: 'TrendingDown',
    insufficient_data: 'HelpCircle'
  };
  return map[trend] || 'HelpCircle';
}

/**
 * Validate classification is one of allowed values
 */
function isValidClassification(classification: string): classification is AIClassification {
  return ['low', 'normal', 'moderate', 'high'].includes(classification);
}

/**
 * Calculate baseline comparison percentage
 */
export function calculateBaselineComparison(current: number, baseline: number): number {
  if (baseline === 0) return 0;
  return ((current - baseline) / baseline) * 100;
}

/**
 * Format confidence as percentage
 */
export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/**
 * QA Twin Integration - Validate AI estimation compliance
 */
export function validateForQATwin(estimations: AIEstimationData[]): {
  passed: boolean;
  violations: string[];
  checkedCount: number;
} {
  const violations: string[] = [];
  let checkedCount = 0;

  estimations.forEach((estimation, index) => {
    checkedCount++;
    const validation = validateAIEstimation(estimation);
    
    if (!validation.isValid) {
      validation.errors.forEach(error => {
        violations.push(`Estimation #${index + 1} (${estimation.parameter || 'Unknown'}): ${error}`);
      });
    }
  });

  return {
    passed: violations.length === 0,
    violations,
    checkedCount
  };
}

/**
 * Check if estimation can be rendered (all requirements met)
 */
export function canRenderEstimation(data: Partial<AIEstimationData>): boolean {
  const validation = validateAIEstimation(data);
  return validation.isValid;
}
