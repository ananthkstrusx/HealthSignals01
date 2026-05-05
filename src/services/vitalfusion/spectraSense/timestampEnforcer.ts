/**
 * SpectraSense 2.0 - Timestamp Enforcer
 * 
 * Ensures every output value includes proper timestamps.
 * No timestamp → No display.
 */

import { OutputTier } from './pefRegistry';

// ============================================================================
// TYPES
// ============================================================================

export interface TimestampedValue<T> {
  value: T;
  measuredAt: string;          // When the actual measurement occurred
  baselineMeasured?: string;   // When the lab baseline was taken
  alignedAt?: string;          // When calibration alignment occurred
  lastConfirmed?: string;      // Last validation timestamp
  displayTimestamp: string;    // Formatted for display
}

export interface TimestampDisplay {
  primary: string;             // Main timestamp text
  secondary?: string;          // Secondary info (e.g., "Recalibrate for best accuracy")
  format: 'date' | 'datetime' | 'relative';
}

// ============================================================================
// TIMESTAMP FORMATTING
// ============================================================================

/**
 * Format date for display
 */
export function formatDateForDisplay(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Format datetime for display
 */
export function formatDateTimeForDisplay(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format relative time (e.g., "2 days ago")
 */
export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

// ============================================================================
// TIMESTAMP ENFORCEMENT
// ============================================================================

/**
 * Enforce timestamp on a value based on tier
 */
export function enforceTimestamp<T>(
  value: T,
  tier: OutputTier,
  baselineDate?: string
): TimestampedValue<T> {
  const now = new Date().toISOString();
  
  return {
    value,
    measuredAt: now,
    baselineMeasured: baselineDate,
    displayTimestamp: getDisplayTimestamp(tier, baselineDate, now),
  };
}

/**
 * Get display timestamp based on tier
 */
export function getDisplayTimestamp(
  tier: OutputTier,
  baselineDate: string | undefined,
  assessedAt: string
): string {
  switch (tier) {
    case 1:
      return baselineDate 
        ? `Lab: ${formatDateForDisplay(baselineDate)}` 
        : `Calibrated: ${formatDateForDisplay(assessedAt)}`;
    
    case 1.5:
      return baselineDate 
        ? `Last measured: ${formatDateForDisplay(baselineDate)}` 
        : `Calibrated: ${formatDateForDisplay(assessedAt)}`;
    
    case 2:
      return baselineDate 
        ? `Last: ${formatDateForDisplay(baselineDate)}` 
        : 'Baseline stale';
    
    case 3:
    default:
      return `Assessed at: ${formatDateTimeForDisplay(assessedAt)}`;
  }
}

/**
 * Get timestamp display object for UI rendering
 */
export function getTimestampDisplay(
  tier: OutputTier,
  baselineDate: string | undefined,
  assessedAt: string
): TimestampDisplay {
  switch (tier) {
    case 1:
      return {
        primary: baselineDate 
          ? `Lab: ${formatDateForDisplay(baselineDate)}` 
          : `Calibrated: ${formatDateForDisplay(assessedAt)}`,
        format: 'date',
      };
    
    case 1.5:
      return {
        primary: baselineDate 
          ? `Last measured: ${formatDateForDisplay(baselineDate)}` 
          : `Calibrated: ${formatDateForDisplay(assessedAt)}`,
        secondary: '💡 Recalibrate for best accuracy',
        format: 'date',
      };
    
    case 2:
      return {
        primary: baselineDate 
          ? `Last: ${formatDateForDisplay(baselineDate)}` 
          : 'Baseline stale',
        secondary: '⚠️ Recalibration recommended',
        format: 'date',
      };
    
    case 3:
    default:
      return {
        primary: `Assessed: ${formatDateTimeForDisplay(assessedAt)}`,
        format: 'datetime',
      };
  }
}

/**
 * Validate that a timestamp exists
 */
export function hasValidTimestamp(timestamp: string | null | undefined): boolean {
  if (!timestamp) return false;
  
  try {
    const date = new Date(timestamp);
    return !isNaN(date.getTime());
  } catch {
    return false;
  }
}

/**
 * Get days since timestamp
 */
export function getDaysSince(timestamp: string): number {
  const date = new Date(timestamp);
  const now = new Date();
  return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}
