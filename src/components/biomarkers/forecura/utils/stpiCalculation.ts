import { mean } from "./signalStats";
import { adaptiveSignalFilter, assessSignalQuality, AdaptiveFilterConfig, normalizeToPhysiologicalRange } from "./advancedSignalProcessing";

type Channels = {
  R: number[];
  G: number[];
  B: number[];
  Y: number[];
};

function computeEnhancedEntropy(arr: number[], windowSize: number = 10) {
  if (!arr.length) return 0;
  
  // Adaptive binning based on signal characteristics
  const range = Math.max(...arr) - Math.min(...arr);
  const optimalBins = Math.min(20, Math.max(5, Math.ceil(Math.sqrt(arr.length))));
  
  const min = Math.min(...arr);
  const binWidth = (range + 1e-10) / optimalBins;
  const bins = Array(optimalBins).fill(0);
  
  arr.forEach(v => {
    const bin = Math.min(optimalBins - 1, Math.floor((v - min) / binWidth));
    bins[bin]++;
  });
  
  const probs = bins.map(count => count / arr.length);
  return -probs.reduce((a, p) => p > 0 ? a + p * Math.log2(p) : a, 0);
}

function computeMultiscaleEntropy(signal: number[]): number {
  if (signal.length < 10) return 0;
  
  const scales = [1, 2, 4];
  const entropies = scales.map(scale => {
    if (signal.length < scale * 5) return 0;
    const coarseGrained = [];
    for (let i = 0; i < Math.floor(signal.length / scale); i++) {
      const sum = signal.slice(i * scale, (i + 1) * scale).reduce((a, b) => a + b, 0);
      coarseGrained.push(sum / scale);
    }
    return computeEnhancedEntropy(coarseGrained);
  });
  
  return mean(entropies.filter(e => e > 0));
}

/**
 * Enhanced SpectroTemporal Pressure Index (STPI) with adaptive processing
 */
export function computeSTPI(channels: Channels, config?: AdaptiveFilterConfig) {
  const { R, G, B, Y } = channels;
  
  // Apply adaptive filtering if config provided
  const filteredR = config ? adaptiveSignalFilter(R, config) : R;
  const filteredG = config ? adaptiveSignalFilter(G, config) : G;
  const filteredB = config ? adaptiveSignalFilter(B, config) : B;
  
  // Enhanced PTT calculation with robust statistics
  const meanR = robustMean(filteredR);
  const robustVariance = computeRobustVariance(filteredR, meanR);
  const ptt = Math.sqrt(robustVariance);
  
  // Enhanced temporal derivative analysis
  const doddt = computeEnhancedDerivative(filteredR);
  
  // Multi-channel entropy analysis
  const pulseEntropy = computeMultiscaleEntropy(filteredG);
  const spectralComplexity = computeSpectralComplexity(filteredG);
  const crossChannelCoherence = computeCrossChannelCoherence(filteredR, filteredG, filteredB);
  
  // Signal quality assessment
  const signalQuality = config ? assessSignalQuality(
    { R: filteredR, G: filteredG, B: filteredB, Y }, 
    config
  ) : { confidence: 0.8 };
  
  // Adaptive weighting based on signal quality and demographics
  const baseGamma = 2.0, baseDelta = 5.3, baseEpsilon = 1.5;
  const qualityFactor = signalQuality.confidence;
  
  // Dynamic weight adjustment
  const gamma = baseGamma * qualityFactor;
  const delta = baseDelta * qualityFactor;
  const epsilon = baseEpsilon * qualityFactor;
  const alpha = 0.8; // Weight for spectral complexity
  const beta = 0.6;  // Weight for cross-channel coherence
  
  // Enhanced STPI formula
  let stpi = gamma * ptt + 
             delta * doddt + 
             epsilon * pulseEntropy + 
             alpha * spectralComplexity + 
             beta * crossChannelCoherence;
  
  // Apply demographic corrections if available
  if (config) {
    const demographicAdjustment = getDemographicSTPIAdjustment(config);
    stpi = stpi * demographicAdjustment;
    
    // Normalize to expected physiological range
    stpi = normalizeToPhysiologicalRange(stpi, 'stpi', config);
  }
  
  // Quality-weighted final result with enhanced precision
  const finalSTPI = stpi * Math.min(1.2, qualityFactor + 0.2);
  
  return Math.round(finalSTPI * 1000) / 1000;
}

// Enhanced helper functions
function robustMean(arr: number[]): number {
  if (!arr.length) return 0;
  
  // Use trimmed mean (remove top and bottom 10%)
  const sorted = [...arr].sort((a, b) => a - b);
  const trimAmount = Math.floor(arr.length * 0.1);
  const trimmed = sorted.slice(trimAmount, -trimAmount || undefined);
  
  return trimmed.length > 0 ? mean(trimmed) : mean(arr);
}

function computeRobustVariance(arr: number[], robustMean: number): number {
  if (arr.length < 2) return 0;
  
  const deviations = arr.map(v => Math.pow(v - robustMean, 2));
  const sorted = deviations.sort((a, b) => a - b);
  
  // Use median of squared deviations for robustness
  const medianIndex = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 
    ? (sorted[medianIndex - 1] + sorted[medianIndex]) / 2
    : sorted[medianIndex];
}

function computeEnhancedDerivative(signal: number[]): number {
  if (signal.length < 3) return 0;
  
  // Use central differences for better accuracy
  let totalDiff = 0;
  let count = 0;
  
  for (let i = 1; i < signal.length - 1; i++) {
    const centralDiff = (signal[i + 1] - signal[i - 1]) / 2;
    totalDiff += Math.abs(centralDiff);
    count++;
  }
  
  // Add boundary derivatives
  if (signal.length >= 2) {
    totalDiff += Math.abs(signal[1] - signal[0]);
    totalDiff += Math.abs(signal[signal.length - 1] - signal[signal.length - 2]);
    count += 2;
  }
  
  return count > 0 ? totalDiff / count : 0;
}

function computeSpectralComplexity(signal: number[]): number {
  if (signal.length < 8) return 0;
  
  // Compute spectral centroid and spread
  const spectrum = computeSimpleSpectrum(signal);
  const spectralCentroid = computeSpectralCentroid(spectrum);
  const spectralSpread = computeSpectralSpread(spectrum, spectralCentroid);
  
  return spectralSpread / (spectralCentroid + 1e-10);
}

function computeCrossChannelCoherence(r: number[], g: number[], b: number[]): number {
  const minLength = Math.min(r.length, g.length, b.length);
  if (minLength < 5) return 0;
  
  // Compute pairwise correlations
  const corrRG = computeCorrelation(r.slice(0, minLength), g.slice(0, minLength));
  const corrRB = computeCorrelation(r.slice(0, minLength), b.slice(0, minLength));
  const corrGB = computeCorrelation(g.slice(0, minLength), b.slice(0, minLength));
  
  return (Math.abs(corrRG) + Math.abs(corrRB) + Math.abs(corrGB)) / 3;
}

function computeCorrelation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length < 2) return 0;
  
  const meanX = mean(x);
  const meanY = mean(y);
  
  let numerator = 0;
  let sumSqX = 0;
  let sumSqY = 0;
  
  for (let i = 0; i < x.length; i++) {
    const deltaX = x[i] - meanX;
    const deltaY = y[i] - meanY;
    numerator += deltaX * deltaY;
    sumSqX += deltaX * deltaX;
    sumSqY += deltaY * deltaY;
  }
  
  const denominator = Math.sqrt(sumSqX * sumSqY);
  return denominator > 0 ? numerator / denominator : 0;
}

function computeSimpleSpectrum(signal: number[]): number[] {
  // Simplified frequency domain representation
  const spectrum: number[] = [];
  const N = signal.length;
  
  for (let k = 0; k < N / 2; k++) {
    let real = 0;
    let imag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = -2 * Math.PI * k * n / N;
      real += signal[n] * Math.cos(angle);
      imag += signal[n] * Math.sin(angle);
    }
    
    spectrum.push(Math.sqrt(real * real + imag * imag));
  }
  
  return spectrum;
}

function computeSpectralCentroid(spectrum: number[]): number {
  let weightedSum = 0;
  let magnitudeSum = 0;
  
  for (let i = 0; i < spectrum.length; i++) {
    weightedSum += i * spectrum[i];
    magnitudeSum += spectrum[i];
  }
  
  return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
}

function computeSpectralSpread(spectrum: number[], centroid: number): number {
  let weightedVariance = 0;
  let magnitudeSum = 0;
  
  for (let i = 0; i < spectrum.length; i++) {
    weightedVariance += spectrum[i] * Math.pow(i - centroid, 2);
    magnitudeSum += spectrum[i];
  }
  
  return magnitudeSum > 0 ? Math.sqrt(weightedVariance / magnitudeSum) : 0;
}

function getDemographicSTPIAdjustment(config: AdaptiveFilterConfig): number {
  let adjustment = 1.0;
  
  // Age-based adjustment
  if (config.age < 30) {
    adjustment *= 0.95; // Lower STPI in younger individuals
  } else if (config.age > 60) {
    adjustment *= 1.1;  // Higher STPI in older individuals
  }
  
  // BMI-based adjustment
  if (config.bmi > 30) {
    adjustment *= 1.15; // Higher STPI in obesity
  } else if (config.bmi < 18.5) {
    adjustment *= 0.9;  // Lower STPI in underweight
  }
  
  // Lighting condition adjustment
  if (config.lighting === 'low') {
    adjustment *= 1.05; // Compensate for poor lighting
  }
  
  return adjustment;
}
