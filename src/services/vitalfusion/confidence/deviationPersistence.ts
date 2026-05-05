/**
 * Biomarker Deviation Persistence Tracking
 * 
 * Tracks how long a biomarker has deviated from baseline in the same direction.
 * Flags chronic deviations (>14 days same direction) for clinician attention.
 */

import type { BiomarkersInput } from './types';

export interface DeviationPersistence {
  daysAboveNormal: number;
  daysBelowNormal: number;
  isChronicDeviation: boolean;
  deviationDirection: 'above' | 'below' | 'normal';
  consecutiveDays: number;
  flaggedForReview: boolean;
  message: string;
}

export interface BiomarkerDeviationTracking {
  hemoglobin?: DeviationPersistence;
  hbA1c?: DeviationPersistence;
  glucose?: DeviationPersistence;
  cholesterol?: DeviationPersistence;
  overallChronicDeviations: number;
  flaggedBiomarkers: string[];
}

// Normal ranges for deviation detection
const NORMAL_RANGES: Record<string, { min: number; max: number; unit: string }> = {
  hemoglobin: { min: 12.0, max: 17.5, unit: 'g/dL' },
  hbA1c: { min: 4.0, max: 5.6, unit: '%' },
  glucose: { min: 70, max: 100, unit: 'mg/dL' },
  cholesterol: { min: 0, max: 200, unit: 'mg/dL' }
};

// Chronic deviation threshold (days)
const CHRONIC_THRESHOLD_DAYS = 14;

// In-memory storage for deviation history
interface DeviationHistory {
  values: number[];
  timestamps: number[];
  deviationDays: { above: number; below: number };
  lastDeviationDirection: 'above' | 'below' | 'normal';
  consecutiveDeviationDays: number;
}

const deviationHistories: Map<string, DeviationHistory> = new Map();

/**
 * Track deviation for a single biomarker
 */
export function trackBiomarkerDeviation(
  biomarker: string,
  currentValue: number,
  userId: string
): DeviationPersistence {
  const historyKey = `${userId}_deviation_${biomarker}`;
  const now = Date.now();
  const normalRange = NORMAL_RANGES[biomarker.toLowerCase()];
  
  if (!normalRange) {
    return {
      daysAboveNormal: 0,
      daysBelowNormal: 0,
      isChronicDeviation: false,
      deviationDirection: 'normal',
      consecutiveDays: 0,
      flaggedForReview: false,
      message: 'No reference range available'
    };
  }

  // Get or create history
  let history = deviationHistories.get(historyKey);
  if (!history) {
    history = {
      values: [],
      timestamps: [],
      deviationDays: { above: 0, below: 0 },
      lastDeviationDirection: 'normal',
      consecutiveDeviationDays: 0
    };
    deviationHistories.set(historyKey, history);
  }

  // Add current value
  history.values.push(currentValue);
  history.timestamps.push(now);

  // Keep only last 60 days
  const sixtyDaysAgo = now - (60 * 24 * 60 * 60 * 1000);
  while (history.timestamps.length > 0 && history.timestamps[0] < sixtyDaysAgo) {
    history.timestamps.shift();
    history.values.shift();
  }

  // Determine current deviation direction
  let currentDirection: 'above' | 'below' | 'normal' = 'normal';
  if (currentValue > normalRange.max) {
    currentDirection = 'above';
  } else if (currentValue < normalRange.min) {
    currentDirection = 'below';
  }

  // Update consecutive days
  if (currentDirection === history.lastDeviationDirection && currentDirection !== 'normal') {
    history.consecutiveDeviationDays++;
  } else if (currentDirection !== 'normal') {
    history.consecutiveDeviationDays = 1;
  } else {
    history.consecutiveDeviationDays = 0;
  }

  // Update deviation days count
  if (currentDirection === 'above') {
    history.deviationDays.above++;
  } else if (currentDirection === 'below') {
    history.deviationDays.below++;
  }

  history.lastDeviationDirection = currentDirection;

  // Determine if chronic
  const isChronicDeviation = history.consecutiveDeviationDays >= CHRONIC_THRESHOLD_DAYS;
  const flaggedForReview = isChronicDeviation;

  // Generate message
  let message = '';
  if (isChronicDeviation) {
    message = `CHRONIC DEVIATION: ${biomarker} has been ${currentDirection} normal for ${history.consecutiveDeviationDays} consecutive days. Clinician review recommended.`;
  } else if (history.consecutiveDeviationDays >= 7) {
    message = `${biomarker} trending ${currentDirection} normal for ${history.consecutiveDeviationDays} days. Monitor closely.`;
  } else if (currentDirection !== 'normal') {
    message = `${biomarker} currently ${currentDirection} normal range.`;
  } else {
    message = `${biomarker} within normal range.`;
  }

  return {
    daysAboveNormal: history.deviationDays.above,
    daysBelowNormal: history.deviationDays.below,
    isChronicDeviation,
    deviationDirection: currentDirection,
    consecutiveDays: history.consecutiveDeviationDays,
    flaggedForReview,
    message
  };
}

/**
 * Track deviations for all biomarkers
 */
export function trackAllBiomarkerDeviations(
  biomarkers: BiomarkersInput,
  userId: string
): BiomarkerDeviationTracking {
  const result: BiomarkerDeviationTracking = {
    overallChronicDeviations: 0,
    flaggedBiomarkers: []
  };

  if (biomarkers.hemoglobin !== undefined) {
    result.hemoglobin = trackBiomarkerDeviation('hemoglobin', biomarkers.hemoglobin, userId);
    if (result.hemoglobin.isChronicDeviation) {
      result.overallChronicDeviations++;
      result.flaggedBiomarkers.push('hemoglobin');
    }
  }

  if (biomarkers.hbA1c !== undefined) {
    result.hbA1c = trackBiomarkerDeviation('hbA1c', biomarkers.hbA1c, userId);
    if (result.hbA1c.isChronicDeviation) {
      result.overallChronicDeviations++;
      result.flaggedBiomarkers.push('hbA1c');
    }
  }

  if (biomarkers.glucose !== undefined) {
    result.glucose = trackBiomarkerDeviation('glucose', biomarkers.glucose, userId);
    if (result.glucose.isChronicDeviation) {
      result.overallChronicDeviations++;
      result.flaggedBiomarkers.push('glucose');
    }
  }

  if (biomarkers.cholesterol !== undefined) {
    result.cholesterol = trackBiomarkerDeviation('cholesterol', biomarkers.cholesterol, userId);
    if (result.cholesterol.isChronicDeviation) {
      result.overallChronicDeviations++;
      result.flaggedBiomarkers.push('cholesterol');
    }
  }

  return result;
}

/**
 * Get deviation alerts for display
 */
export function getDeviationAlerts(tracking: BiomarkerDeviationTracking): string[] {
  const alerts: string[] = [];

  if (tracking.hemoglobin?.flaggedForReview) {
    alerts.push(tracking.hemoglobin.message);
  }
  if (tracking.hbA1c?.flaggedForReview) {
    alerts.push(tracking.hbA1c.message);
  }
  if (tracking.glucose?.flaggedForReview) {
    alerts.push(tracking.glucose.message);
  }
  if (tracking.cholesterol?.flaggedForReview) {
    alerts.push(tracking.cholesterol.message);
  }

  if (tracking.overallChronicDeviations >= 2) {
    alerts.unshift(`ATTENTION: ${tracking.overallChronicDeviations} biomarkers show chronic deviations. Comprehensive review recommended.`);
  }

  return alerts;
}

/**
 * Reset deviation history for a user
 */
export function resetDeviationHistory(userId: string): void {
  const keysToDelete: string[] = [];
  deviationHistories.forEach((_, key) => {
    if (key.startsWith(`${userId}_deviation_`)) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => deviationHistories.delete(key));
}
