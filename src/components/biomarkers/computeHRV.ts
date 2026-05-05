
/**
 * Legacy HRV estimation - DEPRECATED
 * Use calculateAdvancedHRV from advanced/rppgHRVCalculation.ts for production
 */
import { calculateAdvancedHRV } from './advanced/rppgHRVCalculation';
import { calculateAdvancedHeartRate } from './advanced/rppgHRCalculation';

/**
 * Rough HRV (Heart Rate Variability) estimation from green OD waveform,
 * for demonstration (using stddev of diff between local green peaks).
 * In real rPPG, HRV is computed from variation in RR intervals detected in pulse.
 * 
 * @deprecated Use calculateAdvancedHRV for production
 */
export function computeHRV(odGreen: number[], fs: number): number {
  if (!odGreen || odGreen.length < 60) return 0;
  // Find local maxima (simple peak detection)
  const peaks: number[] = [];
  for (let i = 1; i < odGreen.length - 1; i++) {
    if (odGreen[i] > odGreen[i - 1] && odGreen[i] > odGreen[i + 1]) {
      peaks.push(i);
    }
  }
  if (peaks.length < 2) return 0;
  // RR intervals in seconds based on fs (sampling rate)
  const rrIntervals = [];
  for (let i = 1; i < peaks.length; i++) {
    rrIntervals.push((peaks[i] - peaks[i - 1]) / fs);
  }
  if (rrIntervals.length < 2) return 0;
  // HRV: stddev of RR intervals (in ms)
  const meanRR = rrIntervals.reduce((a, v) => a + v, 0) / rrIntervals.length;
  const squareDiffs = rrIntervals.map(x => Math.pow(x - meanRR, 2));
  const stdRR = Math.sqrt(squareDiffs.reduce((a, v) => a + v, 0) / squareDiffs.length);
  return stdRR * 1000; // milliseconds
}

/**
 * Enhanced HR/HRV calculation with Forecura proprietary algorithms
 * Integrates advanced rPPG processing with fine-tuning considerations
 */
export function computeAdvancedBiomarkers(
  signals: { R: number[]; G: number[]; B: number[]; Y: number[] },
  fs: number = 30,
  userEmail?: string,
  demographicParams?: {
    age?: number;
    skinTone?: 'light' | 'medium' | 'dark';
    fitnessLevel?: 'low' | 'medium' | 'high';
    lighting?: 'low' | 'normal' | 'bright';
  }
) {
  // Calculate advanced heart rate
  const hrResult = calculateAdvancedHeartRate(signals, fs, userEmail, {
    skinTone: demographicParams?.skinTone || 'medium',
    age: demographicParams?.age || 35,
    lighting: demographicParams?.lighting || 'normal',
    motionLevel: 'low'
  });

  // Calculate advanced HRV
  const hrvResult = calculateAdvancedHRV(signals, fs, userEmail, {
    age: demographicParams?.age || 35,
    skinTone: demographicParams?.skinTone || 'medium',
    fitnessLevel: demographicParams?.fitnessLevel || 'medium',
    stressLevel: 'medium',
    timeOfDay: 'afternoon'
  });

  return {
    heartRate: hrResult.heartRate,
    hrv: hrvResult.overallHRV,
    hrDetails: hrResult,
    hrvDetails: hrvResult
  };
}
