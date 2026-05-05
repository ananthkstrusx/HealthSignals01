/**
 * Module 4: Circadian Alignment Scoring
 * 
 * Formula: CAS = 1 − (|Observed Value − Circadian Expected Mean| ÷ Circadian Tolerance)
 * 
 * Applies time-of-day physiological priors
 * Penalizes deviations from expected circadian envelopes
 * Increases confidence for circadian-consistent readings
 */

import type { CircadianAlignmentScore, VitalsInput } from './types';

// Circadian expected ranges by time of day
interface CircadianProfile {
  expectedMean: number;
  tolerance: number;
}

interface CircadianProfiles {
  morning: CircadianProfile;   // 6am - 12pm
  afternoon: CircadianProfile; // 12pm - 6pm
  evening: CircadianProfile;   // 6pm - 10pm
  night: CircadianProfile;     // 10pm - 6am
}

const CIRCADIAN_PROFILES: Record<string, CircadianProfiles> = {
  heartRate: {
    morning: { expectedMean: 72, tolerance: 20 },
    afternoon: { expectedMean: 75, tolerance: 22 },
    evening: { expectedMean: 70, tolerance: 20 },
    night: { expectedMean: 60, tolerance: 15 }
  },
  respiratoryRate: {
    morning: { expectedMean: 14, tolerance: 4 },
    afternoon: { expectedMean: 15, tolerance: 5 },
    evening: { expectedMean: 14, tolerance: 4 },
    night: { expectedMean: 12, tolerance: 3 }
  },
  systolicBP: {
    morning: { expectedMean: 125, tolerance: 25 },
    afternoon: { expectedMean: 130, tolerance: 25 },
    evening: { expectedMean: 125, tolerance: 25 },
    night: { expectedMean: 115, tolerance: 20 }
  },
  diastolicBP: {
    morning: { expectedMean: 78, tolerance: 15 },
    afternoon: { expectedMean: 80, tolerance: 15 },
    evening: { expectedMean: 78, tolerance: 15 },
    night: { expectedMean: 70, tolerance: 12 }
  },
  hrv: {
    morning: { expectedMean: 45, tolerance: 25 },
    afternoon: { expectedMean: 40, tolerance: 25 },
    evening: { expectedMean: 50, tolerance: 30 },
    night: { expectedMean: 55, tolerance: 30 }
  },
  spO2: {
    morning: { expectedMean: 97, tolerance: 3 },
    afternoon: { expectedMean: 97, tolerance: 3 },
    evening: { expectedMean: 97, tolerance: 3 },
    night: { expectedMean: 96, tolerance: 4 }
  }
};

/**
 * Get time of day category from hour
 */
function getTimeOfDay(hour: number): keyof CircadianProfiles {
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  if (hour >= 18 && hour < 22) return 'evening';
  return 'night';
}

/**
 * Compute Circadian Alignment Score for a single parameter
 */
export function computeCircadianAlignmentSingle(
  parameter: string,
  observedValue: number,
  timestamp?: Date,
  timezone?: string
): CircadianAlignmentScore {
  const now = timestamp || new Date();
  const hour = now.getHours();
  const timeOfDay = getTimeOfDay(hour);
  
  const profiles = CIRCADIAN_PROFILES[parameter];
  if (!profiles) {
    // No circadian profile for this parameter
    return {
      score: 1,
      timeOfDay,
      expectedMean: observedValue,
      observedValue,
      tolerance: 0,
      alignmentStatus: 'aligned'
    };
  }

  const profile = profiles[timeOfDay];
  const deviation = Math.abs(observedValue - profile.expectedMean);
  
  // CAS Formula: 1 − (|Observed − Expected Mean| ÷ Tolerance)
  const rawCAS = 1 - (deviation / profile.tolerance);
  const score = Math.max(0, Math.min(1, rawCAS));

  // Determine alignment status
  let alignmentStatus: 'aligned' | 'minor_deviation' | 'significant_deviation';
  if (score >= 0.7) {
    alignmentStatus = 'aligned';
  } else if (score >= 0.4) {
    alignmentStatus = 'minor_deviation';
  } else {
    alignmentStatus = 'significant_deviation';
  }

  return {
    score: Math.round(score * 100) / 100,
    timeOfDay,
    expectedMean: profile.expectedMean,
    observedValue,
    tolerance: profile.tolerance,
    alignmentStatus
  };
}

/**
 * Compute aggregate Circadian Alignment Score across all vitals
 */
export function computeCircadianAlignment(
  vitals: VitalsInput,
  timestamp?: Date,
  timezone?: string
): CircadianAlignmentScore {
  const scores: CircadianAlignmentScore[] = [];
  const parameters: { key: string; value: number | undefined }[] = [
    { key: 'heartRate', value: vitals.heartRate },
    { key: 'respiratoryRate', value: vitals.respiratoryRate },
    { key: 'hrv', value: vitals.hrv },
    { key: 'spO2', value: vitals.spO2 },
    { key: 'systolicBP', value: vitals.systolicBP },
    { key: 'diastolicBP', value: vitals.diastolicBP }
  ];

  for (const param of parameters) {
    if (param.value !== undefined && param.value > 0) {
      scores.push(computeCircadianAlignmentSingle(
        param.key,
        param.value,
        timestamp,
        timezone
      ));
    }
  }

  if (scores.length === 0) {
    const now = timestamp || new Date();
    return {
      score: 0.5,
      timeOfDay: getTimeOfDay(now.getHours()),
      expectedMean: 0,
      observedValue: 0,
      tolerance: 0,
      alignmentStatus: 'aligned'
    };
  }

  // Average all circadian alignment scores
  const avgScore = scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
  
  // Count deviations
  const significantDeviations = scores.filter(s => s.alignmentStatus === 'significant_deviation').length;
  const minorDeviations = scores.filter(s => s.alignmentStatus === 'minor_deviation').length;

  let overallStatus: 'aligned' | 'minor_deviation' | 'significant_deviation';
  if (significantDeviations > 0) {
    overallStatus = 'significant_deviation';
  } else if (minorDeviations > scores.length / 2) {
    overallStatus = 'minor_deviation';
  } else {
    overallStatus = 'aligned';
  }

  const now = timestamp || new Date();
  return {
    score: Math.round(avgScore * 100) / 100,
    timeOfDay: getTimeOfDay(now.getHours()),
    expectedMean: 0, // Aggregate doesn't have single expected
    observedValue: 0,
    tolerance: 0,
    alignmentStatus: overallStatus
  };
}

/**
 * Get circadian feedback messages
 */
export function getCircadianFeedback(alignment: CircadianAlignmentScore): string[] {
  const feedback: string[] = [];
  
  if (alignment.alignmentStatus === 'significant_deviation') {
    feedback.push(`Readings deviate from typical ${alignment.timeOfDay} patterns. This may be normal for you.`);
  } else if (alignment.alignmentStatus === 'minor_deviation') {
    feedback.push(`Some readings show minor variation from expected ${alignment.timeOfDay} ranges.`);
  }
  
  return feedback;
}
