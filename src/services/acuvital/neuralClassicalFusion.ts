/**
 * AcuVital One — Neural-Classical Fusion (Phase C)
 * 
 * Fuses neural rPPG waveform with classical rPPG pipeline output.
 * HR_final = 0.6 × neural_HR + 0.4 × classical_HR
 * 
 * Only fuses if neural confidence > threshold (0.5).
 * If neural unavailable: classical estimate used at 100%.
 */

import type { NeuralRppgOutput } from './neuralRppgEngine';

export interface FusionResult {
  hrFinal: number;
  neuralHR: number | null;
  classicalHR: number;
  neuralWeight: number;
  classicalWeight: number;
  fusionApplied: boolean;
  neuralConfidence: number;
}

const NEURAL_WEIGHT = 0.6;
const CLASSICAL_WEIGHT = 0.4;
const NEURAL_CONFIDENCE_THRESHOLD = 0.5;

/**
 * Extract HR from a predicted PPG waveform using peak detection.
 */
function extractHRFromWaveform(
  waveform: number[],
  samplingRate: number
): number | null {
  if (waveform.length < samplingRate * 2) return null;

  // Simple peak detection
  const windowSize = Math.floor(samplingRate * 0.3);
  const peaks: number[] = [];

  const mean = waveform.reduce((a, b) => a + b, 0) / waveform.length;
  const threshold = mean + (Math.max(...waveform) - mean) * 0.5;

  for (let i = windowSize; i < waveform.length - windowSize; i++) {
    if (
      waveform[i] > threshold &&
      waveform[i] >= Math.max(...waveform.slice(i - windowSize, i)) &&
      waveform[i] >= Math.max(...waveform.slice(i + 1, i + windowSize + 1))
    ) {
      peaks.push(i);
      i += Math.floor(samplingRate * 0.4); // Refractory period
    }
  }

  if (peaks.length < 2) return null;

  // Calculate mean RR interval
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const intervalMs = ((peaks[i] - peaks[i - 1]) / samplingRate) * 1000;
    if (intervalMs >= 300 && intervalMs <= 2000) {
      intervals.push(intervalMs);
    }
  }

  if (intervals.length === 0) return null;

  const meanInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  return 60000 / meanInterval;
}

/**
 * Fuse neural and classical HR estimates.
 * 
 * @param neuralOutput - Output from neural rPPG engine (null if unavailable)
 * @param classicalHR - HR from classical rPPG pipeline
 * @param samplingRate - Sampling rate for waveform analysis
 * @returns Fused HR result
 */
export function fuseNeuralClassical(
  neuralOutput: NeuralRppgOutput | null,
  classicalHR: number,
  samplingRate: number
): FusionResult {
  // No neural output → 100% classical
  if (!neuralOutput) {
    return {
      hrFinal: classicalHR,
      neuralHR: null,
      classicalHR,
      neuralWeight: 0,
      classicalWeight: 1,
      fusionApplied: false,
      neuralConfidence: 0,
    };
  }

  // Below confidence threshold → 100% classical
  if (neuralOutput.confidence < NEURAL_CONFIDENCE_THRESHOLD) {
    console.log('🧠 Neural-Classical Fusion: Neural confidence too low', {
      neuralConfidence: neuralOutput.confidence,
      threshold: NEURAL_CONFIDENCE_THRESHOLD,
    });
    return {
      hrFinal: classicalHR,
      neuralHR: null,
      classicalHR,
      neuralWeight: 0,
      classicalWeight: 1,
      fusionApplied: false,
      neuralConfidence: neuralOutput.confidence,
    };
  }

  // Extract HR from neural waveform
  const neuralHR = extractHRFromWaveform(neuralOutput.predictedWaveform, samplingRate);

  if (neuralHR === null || neuralHR < 40 || neuralHR > 200) {
    console.warn('🧠 Neural-Classical Fusion: Invalid neural HR, using classical only');
    return {
      hrFinal: classicalHR,
      neuralHR: null,
      classicalHR,
      neuralWeight: 0,
      classicalWeight: 1,
      fusionApplied: false,
      neuralConfidence: neuralOutput.confidence,
    };
  }

  // Fuse: HR_final = 0.6 × neural_HR + 0.4 × classical_HR
  const hrFinal = NEURAL_WEIGHT * neuralHR + CLASSICAL_WEIGHT * classicalHR;

  console.log('🧠 Neural-Classical Fusion:', {
    neuralHR: neuralHR.toFixed(1),
    classicalHR: classicalHR.toFixed(1),
    hrFinal: hrFinal.toFixed(1),
    neuralWeight: NEURAL_WEIGHT,
    classicalWeight: CLASSICAL_WEIGHT,
    neuralConfidence: neuralOutput.confidence,
  });

  return {
    hrFinal,
    neuralHR,
    classicalHR,
    neuralWeight: NEURAL_WEIGHT,
    classicalWeight: CLASSICAL_WEIGHT,
    fusionApplied: true,
    neuralConfidence: neuralOutput.confidence,
  };
}
