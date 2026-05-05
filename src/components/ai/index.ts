/**
 * AI Estimation Components - Platform-wide enforcement
 */

// Core components for displaying AI estimations
export { AIEstimatedValue, AIIndicatorBadge, AIDisclaimerBanner } from './AIEstimatedValue';
export { AIEstimationDisplay } from './AIEstimationDisplay';
export { AIEstimationAlert, AIEstimationAlertList } from './AIEstimationAlert';

// Re-export types and utilities
export type { 
  AIEstimationData, 
  AIClassification, 
  TrendDirection,
  AIEstimationValidation 
} from '@/types/aiEstimation';

export { 
  AI_ESTIMATION_DISCLAIMER,
  AI_ESTIMATION_DISCLAIMER_SHORT,
  FORBIDDEN_DIAGNOSTIC_PHRASES
} from '@/types/aiEstimation';

export {
  validateAIEstimation,
  validateDisplayText,
  formatEstimationLabel,
  formatUserAlert,
  getClassificationDisplayText,
  getTrendDisplayText,
  getClassificationColor,
  getClassificationBgColor,
  formatConfidence,
  calculateBaselineComparison,
  validateForQATwin,
  canRenderEstimation,
  containsDiagnosticLanguage
} from '@/services/aiEstimationEnforcement';
