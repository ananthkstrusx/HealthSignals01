/**
 * AcuRhythm — Type Definitions
 * Cardiac rhythm analysis visualization types
 * Non-diagnostic: AI Estimate — Not for Diagnostics
 */

export type RhythmState = 'NORMAL' | 'IRREGULAR' | 'AFIB_LIKELY';

export type SignalQuality = 'HIGH' | 'MEDIUM' | 'LOW';

export type ConfidenceLabel = 'LOW' | 'MEDIUM' | 'HIGH';

export type AfibRiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface IBIDataPoint {
  time: number;       // seconds offset
  ibi: number;        // inter-beat interval in ms
  irregular: boolean; // flagged as irregular
}

export interface WaveformPoint {
  x: number;
  y: number;
  isPeak: boolean;
}

export interface AcuRhythmResult {
  rhythmState: RhythmState;
  confidence: number;          // 0–1
  confidenceLabel: ConfidenceLabel;
  signalQuality: SignalQuality;
  variabilityScore: number;    // 0–1
  trendStability: number;      // 0–1
  afibRiskScore: number;       // 0–1
  afibRiskLevel: AfibRiskLevel;
  ibiSeries: IBIDataPoint[];
  waveformData: WaveformPoint[];
  timestamp: string;
}

export interface ConfidenceWeights {
  modelProbability: number;    // 0.6
  signalQuality: number;       // 0.25
  featureStability: number;    // 0.15
}

export const DEFAULT_CONFIDENCE_WEIGHTS: ConfidenceWeights = {
  modelProbability: 0.6,
  signalQuality: 0.25,
  featureStability: 0.15,
};

export const ACURHYTHM_DISCLAIMER =
  'AI Estimate — Not for Diagnostics. This is a wellness screening tool and does not replace professional medical evaluation.';
