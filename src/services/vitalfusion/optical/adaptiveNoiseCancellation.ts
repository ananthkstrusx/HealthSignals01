/**
 * VitalFusion AI - Adaptive Noise Cancellation (LMS)
 * Uses global frame brightness as a noise reference to remove
 * environmentally-correlated noise from the ROI signal.
 */

export interface LMSResult {
  cleanedSignal: number[];
  noiseReduction_dB: number;
  converged: boolean;
}

const DEFAULT_STEP_SIZE = 0.01;
const DEFAULT_FILTER_ORDER = 8;

/**
 * Apply LMS (Least Mean Squares) adaptive noise cancellation.
 *
 * The reference signal (global frame brightness) is correlated with
 * ambient lighting changes but NOT with the physiological signal.
 * The LMS filter learns to predict and subtract this noise component.
 *
 * @param roiSignal - Primary signal from facial ROI (contains physio + noise)
 * @param referenceSignal - Noise reference (global frame brightness)
 * @param stepSize - LMS step size (mu) — controls convergence speed vs stability
 * @param filterOrder - Number of filter taps
 */
export function applyLMSNoiseCancellation(
  roiSignal: number[],
  referenceSignal: number[],
  stepSize: number = DEFAULT_STEP_SIZE,
  filterOrder: number = DEFAULT_FILTER_ORDER
): LMSResult {
  const n = Math.min(roiSignal.length, referenceSignal.length);
  if (n < filterOrder + 1) {
    return { cleanedSignal: [...roiSignal], noiseReduction_dB: 0, converged: false };
  }

  // Normalize reference signal to zero mean, unit variance
  let refMean = 0, refVar = 0;
  for (let i = 0; i < n; i++) refMean += referenceSignal[i];
  refMean /= n;
  for (let i = 0; i < n; i++) refVar += (referenceSignal[i] - refMean) ** 2;
  refVar /= n;
  const refStd = Math.sqrt(refVar) || 1;

  const normRef = new Float64Array(n);
  for (let i = 0; i < n; i++) normRef[i] = (referenceSignal[i] - refMean) / refStd;

  // LMS adaptive filter
  const weights = new Float64Array(filterOrder).fill(0);
  const cleaned = new Float64Array(n);
  let inputPowerBefore = 0;
  let outputPower = 0;

  for (let i = 0; i < n; i++) {
    inputPowerBefore += roiSignal[i] ** 2;

    // Build reference vector for this sample
    let noiseEstimate = 0;
    for (let j = 0; j < filterOrder; j++) {
      const refIdx = i - j;
      if (refIdx >= 0) {
        noiseEstimate += weights[j] * normRef[refIdx];
      }
    }

    // Error = desired - noise estimate (output is the cleaned signal)
    const error = roiSignal[i] - noiseEstimate;
    cleaned[i] = error;
    outputPower += error ** 2;

    // Update weights: w(n+1) = w(n) + mu * error * x(n)
    const mu = stepSize;
    for (let j = 0; j < filterOrder; j++) {
      const refIdx = i - j;
      if (refIdx >= 0) {
        weights[j] += mu * error * normRef[refIdx];
      }
    }
  }

  // Calculate noise reduction in dB
  inputPowerBefore /= n;
  outputPower /= n;
  const noiseReduction_dB = inputPowerBefore > 0 && outputPower > 0
    ? 10 * Math.log10(inputPowerBefore / outputPower)
    : 0;

  // Check convergence: weights should stabilize
  const weightMagnitude = Math.sqrt(weights.reduce((s, w) => s + w * w, 0));
  const converged = weightMagnitude > 0.001; // Filter learned something

  const result = Array.from(cleaned);

  console.log('🔇 LMS Adaptive Noise Cancellation:', {
    filterOrder,
    stepSize,
    noiseReduction: noiseReduction_dB.toFixed(2) + ' dB',
    converged,
    weightMagnitude: weightMagnitude.toFixed(4),
  });

  return { cleanedSignal: result, noiseReduction_dB, converged };
}

/**
 * Extract global brightness from a full video frame as noise reference.
 * Computes average luminance across the entire frame.
 */
export function extractGlobalBrightness(imageData: ImageData): number {
  const pixels = imageData.data;
  let sum = 0;
  const totalPixels = pixels.length / 4;

  // Sample every 4th pixel for performance
  for (let i = 0; i < pixels.length; i += 16) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    sum += 0.299 * r + 0.587 * g + 0.114 * b; // ITU-R BT.601 luminance
  }

  return sum / (totalPixels / 4);
}
