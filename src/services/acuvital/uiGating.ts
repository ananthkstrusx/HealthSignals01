/**
 * AcuVital UI Gating Service
 * 
 * Determines display eligibility based on confidence scores.
 * PSNR-aware: LOW/INSUFFICIENT PSNR suppresses numeric output regardless of SQI.
 * 
 * Gating Rules:
 * - Low confidence (<0.5) OR PSNR LOW/INSUFFICIENT: HIDE completely
 * - Medium confidence (0.5-0.75) OR PSNR LOW: TREND only (no numeric)
 * - High confidence (≥0.75) AND PSNR ≥ MEDIUM: NUMERIC + TREND
 */

export type DisplayEligibility = 'hidden' | 'trend_only' | 'numeric_trend';
export type PSNRLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';

/**
 * Get display eligibility based on confidence score
 */
export function getDisplayEligibility(confidence: number): DisplayEligibility {
  if (confidence < 0.5) return 'hidden';
  if (confidence < 0.75) return 'trend_only';
  return 'numeric_trend';
}

/**
 * Check if a metric should be displayed at all
 */
export function shouldDisplay(confidence: number): boolean {
  return confidence >= 0.5;
}

/**
 * Check if a metric should show numeric value.
 * Respects PSNR gating: LOW or INSUFFICIENT PSNR suppresses numeric
 * output regardless of SQI confidence score.
 */
export function shouldShowNumeric(
  confidence: number,
  psnrLevel?: PSNRLevel
): boolean {
  // PSNR gate takes precedence — suppresses numeric even with high SQI
  if (psnrLevel === 'LOW' || psnrLevel === 'INSUFFICIENT') {
    return false;
  }
  return confidence >= 0.75;
}

/**
 * Check if a metric should show trend indicator
 */
export function shouldShowTrend(confidence: number): boolean {
  return confidence >= 0.5;
}

/**
 * Get display eligibility label for UI
 */
export function getEligibilityLabel(eligibility: DisplayEligibility): string {
  switch (eligibility) {
    case 'hidden':
      return 'Insufficient confidence';
    case 'trend_only':
      return 'Trend only';
    case 'numeric_trend':
      return 'Full display';
  }
}

/**
 * Get color class for confidence badge
 */
export function getConfidenceBadgeClass(confidence: number): string {
  if (confidence >= 0.75) return 'bg-green-100 text-green-800 border-green-200';
  if (confidence >= 0.5) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  return 'bg-red-100 text-red-800 border-red-200';
}

/**
 * Format confidence as percentage
 */
export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/**
 * Get the user-facing signal quality message for PSNR level.
 * Used when displaying gating feedback in UI.
 */
export function getConfidenceMessage(psnrLevel: PSNRLevel): string {
  switch (psnrLevel) {
    case 'HIGH':
      return 'Signal quality: Excellent';
    case 'MEDIUM':
      return 'Signal quality: Good';
    case 'LOW':
      return 'Improving signal quality';
    case 'INSUFFICIENT':
      return 'Improving signal quality';
  }
}

/**
 * Get PSNR badge color class for UI rendering
 */
export function getPSNRBadgeClass(psnrLevel: PSNRLevel): string {
  switch (psnrLevel) {
    case 'HIGH':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'MEDIUM':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'LOW':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'INSUFFICIENT':
      return 'bg-red-100 text-red-800 border-red-200';
  }
}

