/**
 * rPPG Signal Quality Index Calculator
 * Evaluates quality of remote photoplethysmography signals
 */

export interface RPPGMetrics {
  waveform: number[];
  snr: number;
  motion: number;
}

export interface RPPGSQIResult {
  overall: number;
  snr: number;
  pulse_strength: number;
  motion: number;
}

/**
 * Calculate rPPG-specific SQI metrics
 */
export const calculateRPPGSQI = (metrics: RPPGMetrics): RPPGSQIResult => {
  // SNR score (0-100): Higher SNR = better quality
  const snrScore = Math.min(100, metrics.snr * 10);

  // Pulse strength from waveform amplitude
  const pulseStrength = calculatePulseStrength(metrics.waveform);

  // Motion score (inverse): Lower motion = better quality
  const motionScore = Math.max(0, 100 - metrics.motion);

  // Weighted overall: SNR 50%, Pulse 30%, Motion 20%
  const overall = Math.round(
    snrScore * 0.5 +
    pulseStrength * 0.3 +
    motionScore * 0.2
  );

  return {
    overall,
    snr: snrScore,
    pulse_strength: pulseStrength,
    motion: motionScore,
  };
};

/**
 * Calculate pulse strength from waveform amplitude
 */
const calculatePulseStrength = (waveform: number[]): number => {
  if (waveform.length === 0) return 0;

  const max = Math.max(...waveform);
  const min = Math.min(...waveform);
  const amplitude = max - min;

  // Normalize to 0-100 (assuming typical amplitude range of 0-50)
  return Math.min(100, (amplitude / 50) * 100);
};
