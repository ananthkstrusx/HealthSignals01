/**
 * VitalFusion AI - Ambient Lighting Flicker Rejection
 * Detects 50Hz/60Hz lighting flicker and removes it via notch filtering.
 */

/**
 * Detect dominant flicker frequency from a signal.
 * Searches for peaks near 50Hz and 60Hz (and their sub-harmonics
 * relative to the camera sampling rate).
 *
 * At 30fps, 50Hz and 60Hz alias to lower frequencies:
 *   50Hz → aliases to ~10Hz (50 mod 30 = 20, but Nyquist folds to 10)
 *   60Hz → aliases to ~0Hz (60 mod 30 = 0, appears as DC or very low freq)
 * So we also check for characteristic flicker patterns in the time domain.
 */
export function detectFlickerFrequency(
  signal: number[],
  fps: number = 30
): number | null {
  if (signal.length < fps * 2) return null; // Need at least 2 seconds

  const n = signal.length;

  // Remove DC
  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;
  const centered = signal.map(v => v - mean);

  // Compute power spectrum via autocorrelation (lightweight, no FFT needed)
  // Check for periodicity at expected flicker intervals
  const flickerCandidates = [
    { freq: 50, label: '50Hz' },
    { freq: 60, label: '60Hz' },
    { freq: 100, label: '100Hz (2nd harmonic 50Hz)' },
    { freq: 120, label: '120Hz (2nd harmonic 60Hz)' },
  ];

  let bestFreq: number | null = null;
  let bestPower = 0;
  const threshold = 0.15; // Minimum autocorrelation strength to declare flicker

  for (const candidate of flickerCandidates) {
    // Period in samples (may be fractional or > n for high frequencies at low fps)
    const periodSamples = fps / candidate.freq;

    if (periodSamples < 1) {
      // Frequency above Nyquist — check aliased frequency
      const aliasedFreq = candidate.freq % fps;
      const aliasedPeriod = aliasedFreq > 0 ? fps / aliasedFreq : 0;
      if (aliasedPeriod >= 2 && aliasedPeriod < n / 2) {
        const power = computeAutocorrelationAt(centered, Math.round(aliasedPeriod));
        if (power > threshold && power > bestPower) {
          bestPower = power;
          bestFreq = candidate.freq;
        }
      }
    } else if (periodSamples >= 2 && periodSamples < n / 2) {
      const power = computeAutocorrelationAt(centered, Math.round(periodSamples));
      if (power > threshold && power > bestPower) {
        bestPower = power;
        bestFreq = candidate.freq;
      }
    }
  }

  if (bestFreq !== null) {
    console.log('💡 Flicker Detected:', {
      frequency: `${bestFreq}Hz`,
      strength: bestPower.toFixed(3),
    });
  }

  return bestFreq;
}

/**
 * Compute normalized autocorrelation at a specific lag
 */
function computeAutocorrelationAt(signal: number[], lag: number): number {
  const n = signal.length;
  if (lag >= n) return 0;

  let sum = 0;
  let norm0 = 0;
  let normLag = 0;

  for (let i = 0; i < n - lag; i++) {
    sum += signal[i] * signal[i + lag];
    norm0 += signal[i] * signal[i];
    normLag += signal[i + lag] * signal[i + lag];
  }

  const denom = Math.sqrt(norm0 * normLag);
  return denom > 0 ? sum / denom : 0;
}

/**
 * Apply IIR notch filter to remove a specific frequency and its harmonics.
 * Uses second-order IIR notch filter (biquad).
 */
export function applyNotchFilter(
  signal: number[],
  fps: number,
  flickerFreq: number,
  bandwidth: number = 2.0 // Hz, width of the notch
): number[] {
  if (signal.length < 3) return [...signal];

  const filtered = [...signal];

  // Apply notch at fundamental and first harmonic
  const frequencies = [flickerFreq, flickerFreq * 2];

  for (const freq of frequencies) {
    // Check if frequency is within Nyquist
    const nyquist = fps / 2;
    const targetFreq = freq <= nyquist ? freq : freq % fps;
    if (targetFreq <= 0 || targetFreq >= nyquist) continue;

    // Biquad notch filter coefficients
    const w0 = (2 * Math.PI * targetFreq) / fps;
    const Q = targetFreq / bandwidth;
    const alpha = Math.sin(w0) / (2 * Q);

    const b0 = 1;
    const b1 = -2 * Math.cos(w0);
    const b2 = 1;
    const a0 = 1 + alpha;
    const a1 = -2 * Math.cos(w0);
    const a2 = 1 - alpha;

    // Normalize
    const nb0 = b0 / a0;
    const nb1 = b1 / a0;
    const nb2 = b2 / a0;
    const na1 = a1 / a0;
    const na2 = a2 / a0;

    // Apply filter (direct form II)
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;

    for (let i = 0; i < filtered.length; i++) {
      const x0 = filtered[i];
      const y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;

      x2 = x1;
      x1 = x0;
      y2 = y1;
      y1 = y0;

      filtered[i] = y0;
    }
  }

  console.log('🔇 Notch Filter Applied:', {
    flickerFreq: `${flickerFreq}Hz`,
    fps: `${fps} fps`,
    bandwidth: `${bandwidth}Hz`,
    signalLength: signal.length,
  });

  return filtered;
}

/**
 * Apply temporal normalization to separate lighting variation from pulse.
 * Subtracts the frame-mean intensity trend (low-pass of global brightness).
 */
export function applyTemporalNormalization(
  signal: number[],
  windowSize: number = 15
): number[] {
  if (signal.length < windowSize) return [...signal];

  // Compute running mean (lighting trend)
  const trend = new Array(signal.length).fill(0);
  const halfW = Math.floor(windowSize / 2);

  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = -halfW; j <= halfW; j++) {
      const idx = i + j;
      if (idx >= 0 && idx < signal.length) {
        sum += signal[idx];
        count++;
      }
    }
    trend[i] = sum / count;
  }

  // Subtract trend (removes slow lighting changes)
  return signal.map((v, i) => v - trend[i]);
}

/**
 * Full flicker rejection pipeline:
 * 1. Detect flicker frequency
 * 2. Apply notch filter if flicker detected
 * 3. Apply temporal normalization
 */
export function applyFlickerRejection(
  signal: number[],
  fps: number = 30
): { filtered: number[]; flickerDetected: number | null } {
  const flickerFreq = detectFlickerFrequency(signal, fps);

  let filtered = [...signal];

  if (flickerFreq !== null) {
    filtered = applyNotchFilter(filtered, fps, flickerFreq);
  }

  // Always apply temporal normalization to remove slow lighting drift
  filtered = applyTemporalNormalization(filtered);

  console.log('✅ Flicker Rejection Complete:', {
    flickerDetected: flickerFreq ? `${flickerFreq}Hz` : 'none',
    inputLength: signal.length,
  });

  return { filtered, flickerDetected: flickerFreq };
}
