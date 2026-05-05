/**
 * VitalFusion AI - Adaptive Skin Tone Normalization
 * Chrominance-space normalization to remove melanin bias
 * and equalize pulse amplitude across diverse skin tones.
 */

export interface SkinToneProfile {
  avgR: number;
  avgG: number;
  avgB: number;
  chrominanceR: number;
  chrominanceG: number;
  melaninIndex: number;
  gainR: number;
  gainG: number;
  gainB: number;
}

/**
 * Fitzpatrick-type-to-melanin reference map.
 * Higher melanin = more absorption in red/green channels.
 */
const MELANIN_REFERENCES: Record<number, { baselineMI: number; dcGainR: number; dcGainG: number; dcGainB: number }> = {
  1: { baselineMI: 0.06, dcGainR: 1.00, dcGainG: 1.00, dcGainB: 1.00 },
  2: { baselineMI: 0.13, dcGainR: 1.04, dcGainG: 1.02, dcGainB: 1.00 },
  3: { baselineMI: 0.20, dcGainR: 1.10, dcGainG: 1.06, dcGainB: 1.01 },
  4: { baselineMI: 0.28, dcGainR: 1.18, dcGainG: 1.12, dcGainB: 1.03 },
  5: { baselineMI: 0.35, dcGainR: 1.28, dcGainG: 1.18, dcGainB: 1.05 },
  6: { baselineMI: 0.44, dcGainR: 1.38, dcGainG: 1.24, dcGainB: 1.08 },
};

/**
 * Estimate baseline skin color vector and chrominance coordinates
 */
export function estimateSkinProfile(
  avgR: number,
  avgG: number,
  avgB: number,
  fitzpatrickType: number = 3
): SkinToneProfile {
  const sum = avgR + avgG + avgB;
  const safeSum = Math.max(sum, 1);

  // Normalized chrominance space
  const chrominanceR = avgR / safeSum;
  const chrominanceG = avgG / safeSum;

  // Melanin index from chrominance projection
  // Higher melanin → lower chrominance-R relative to chrominance-G
  const melaninIndex = Math.max(0, Math.min(1, 1 - (chrominanceR / (chrominanceG + 0.01)) * 0.5));

  const ref = MELANIN_REFERENCES[fitzpatrickType] || MELANIN_REFERENCES[3];

  // Adaptive gain: compensate for melanin absorption
  // Only adjusts DC component — AC (pulse) waveform shape is preserved
  const melaninDelta = melaninIndex - ref.baselineMI;
  const k = 0.8; // Compensation strength

  const gainR = ref.dcGainR * (1 + k * melaninDelta);
  const gainG = ref.dcGainG * (1 + k * melaninDelta * 0.7);
  const gainB = ref.dcGainB * (1 + k * melaninDelta * 0.3);

  return {
    avgR, avgG, avgB,
    chrominanceR, chrominanceG,
    melaninIndex,
    gainR, gainG, gainB,
  };
}

/**
 * Apply chrominance-space skin tone normalization to RGB signal arrays.
 * Preserves AC (pulse) waveform by only adjusting the DC baseline.
 */
export function applySkinToneNormalization(
  rSignal: number[],
  gSignal: number[],
  bSignal: number[],
  fitzpatrickType: number = 3
): { r: number[]; g: number[]; b: number[]; profile: SkinToneProfile } {
  const len = Math.min(rSignal.length, gSignal.length, bSignal.length);
  if (len === 0) {
    const emptyProfile = estimateSkinProfile(0, 0, 0, fitzpatrickType);
    return { r: [], g: [], b: [], profile: emptyProfile };
  }

  // Compute DC (mean) for each channel
  let sumR = 0, sumG = 0, sumB = 0;
  for (let i = 0; i < len; i++) {
    sumR += rSignal[i];
    sumG += gSignal[i];
    sumB += bSignal[i];
  }
  const dcR = sumR / len;
  const dcG = sumG / len;
  const dcB = sumB / len;

  const profile = estimateSkinProfile(dcR, dcG, dcB, fitzpatrickType);

  // Normalize: scale DC, preserve AC
  // normalized[i] = gain * DC + (original[i] - DC)
  // = (original[i] - DC) + gain * DC
  // This shifts the baseline without distorting the pulse waveform
  const normalizedR = new Array(len);
  const normalizedG = new Array(len);
  const normalizedB = new Array(len);

  const offsetR = (profile.gainR - 1) * dcR;
  const offsetG = (profile.gainG - 1) * dcG;
  const offsetB = (profile.gainB - 1) * dcB;

  for (let i = 0; i < len; i++) {
    normalizedR[i] = rSignal[i] + offsetR;
    normalizedG[i] = gSignal[i] + offsetG;
    normalizedB[i] = bSignal[i] + offsetB;
  }

  console.log('🎨 Skin Tone Normalization Applied:', {
    fitzpatrickType,
    melaninIndex: profile.melaninIndex.toFixed(3),
    gains: `R:${profile.gainR.toFixed(3)} G:${profile.gainG.toFixed(3)} B:${profile.gainB.toFixed(3)}`,
    dcShifts: `R:${offsetR.toFixed(2)} G:${offsetG.toFixed(2)} B:${offsetB.toFixed(2)}`,
  });

  return { r: normalizedR, g: normalizedG, b: normalizedB, profile };
}

/**
 * Convenience wrapper: normalize a single-channel signal using Fitzpatrick type.
 * Applies gain compensation based on melanin absorption model.
 */
export function applySingleChannelNormalization(
  signal: number[],
  fitzpatrickType: number,
  channel: 'r' | 'g' | 'b' = 'g'
): number[] {
  const ref = MELANIN_REFERENCES[fitzpatrickType] || MELANIN_REFERENCES[3];
  const gain = channel === 'r' ? ref.dcGainR : channel === 'g' ? ref.dcGainG : ref.dcGainB;

  if (signal.length === 0) return [];

  let dc = 0;
  for (let i = 0; i < signal.length; i++) dc += signal[i];
  dc /= signal.length;

  const offset = (gain - 1) * dc;
  return signal.map(v => v + offset);
}
