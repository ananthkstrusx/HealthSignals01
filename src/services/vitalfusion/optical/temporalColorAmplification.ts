/**
 * VitalFusion AI - Temporal Color Amplification
 * Amplifies subtle blood volume color changes in the heart rate band.
 */

export interface AmplificationResult {
  amplifiedSignal: number[];
  amplificationFactor: number;
  bufferLength: number;
}

const DEFAULT_BUFFER_SECONDS = 25; // 20-30s range
const DEFAULT_AMPLIFICATION = 3.5; // 2-5x range

/**
 * Circular buffer for rolling frame averages.
 */
export class TemporalColorBuffer {
  private buffer: number[];
  private head = 0;
  private count = 0;
  private readonly capacity: number;

  constructor(fps: number = 30, bufferSeconds: number = DEFAULT_BUFFER_SECONDS) {
    this.capacity = Math.floor(fps * bufferSeconds);
    this.buffer = new Array(this.capacity).fill(0);
  }

  push(value: number): void {
    this.buffer[this.head] = value;
    this.head = (this.head + 1) % this.capacity;
    if (this.count < this.capacity) this.count++;
  }

  getSignal(): number[] {
    if (this.count < this.capacity) {
      // Buffer not full yet — return what we have in order
      const result: number[] = [];
      for (let i = 0; i < this.count; i++) {
        result.push(this.buffer[i]);
      }
      return result;
    }
    // Full buffer — read from head (oldest) to head-1 (newest)
    const result: number[] = [];
    for (let i = 0; i < this.capacity; i++) {
      result.push(this.buffer[(this.head + i) % this.capacity]);
    }
    return result;
  }

  get length(): number {
    return this.count;
  }

  get maxLength(): number {
    return this.capacity;
  }

  reset(): void {
    this.buffer.fill(0);
    this.head = 0;
    this.count = 0;
  }
}

/**
 * Amplify temporal color changes in the heart rate frequency band.
 *
 * @param signal - ROI average signal (from rolling buffer)
 * @param fps - Capture frame rate
 * @param amplificationFactor - Amplification multiplier (2-5)
 * @param lowCutoff - Low frequency cutoff (Hz)
 * @param highCutoff - High frequency cutoff (Hz)
 */
export function amplifyTemporalColor(
  signal: number[],
  fps: number = 30,
  amplificationFactor: number = DEFAULT_AMPLIFICATION,
  lowCutoff: number = 0.7,
  highCutoff: number = 4.0
): AmplificationResult {
  const n = signal.length;
  if (n < fps) {
    return { amplifiedSignal: [...signal], amplificationFactor, bufferLength: n };
  }

  // Step 1: Remove DC component
  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;

  const centered = new Float64Array(n);
  for (let i = 0; i < n; i++) centered[i] = signal[i] - mean;

  // Step 2: Apply temporal bandpass filter (cascaded first-order IIR)
  const filtered = new Float64Array(n);

  // High-pass (remove DC and very low frequencies)
  const alphaHP = 1 / (1 + fps / (2 * Math.PI * lowCutoff));
  filtered[0] = centered[0];
  for (let i = 1; i < n; i++) {
    filtered[i] = alphaHP * (filtered[i - 1] + centered[i] - centered[i - 1]);
  }

  // Low-pass (remove high frequency noise)
  const alphaLP = (2 * Math.PI * highCutoff) / (fps + 2 * Math.PI * highCutoff);
  const lpFiltered = new Float64Array(n);
  lpFiltered[0] = filtered[0];
  for (let i = 1; i < n; i++) {
    lpFiltered[i] = alphaLP * filtered[i] + (1 - alphaLP) * lpFiltered[i - 1];
  }

  // Step 3: Amplify filtered signal
  const amplified = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    amplified[i] = lpFiltered[i] * amplificationFactor;
  }

  // Step 4: Reconstruct — add amplified signal back to original
  const result: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    result[i] = mean + centered[i] + amplified[i];
  }

  console.log('🔊 Temporal Color Amplification:', {
    bufferLength: n,
    amplificationFactor,
    band: `${lowCutoff}-${highCutoff} Hz`,
    signalRange: `${Math.min(...result).toFixed(2)} - ${Math.max(...result).toFixed(2)}`,
  });

  return { amplifiedSignal: result, amplificationFactor, bufferLength: n };
}
