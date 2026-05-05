/**
 * Advanced Heart Rate Variability (HRV) calculation from rPPG signals
 * Access restricted to: asubramanian@trustr.ai, asubramanian@forecura.ai
 * 
 * Implements proprietary Forecura HRV formulae with fine-tuning considerations
 */

interface RPPGSignals {
  R: number[];
  G: number[];
  B: number[];
  Y: number[];
}

interface HRVResults {
  // Time domain metrics
  meanIBI: number;      // Mean inter-beat interval (ms)
  SDNN: number;         // Standard deviation of NN intervals (ms)
  RMSSD: number;        // Root mean square of successive differences (ms)
  
  // Frequency domain metrics
  LF: number;           // Low frequency power (0.04-0.15 Hz)
  HF: number;           // High frequency power (0.15-0.4 Hz)
  LF_HF_ratio: number;  // LF/HF ratio
  
  // Overall HRV score
  overallHRV: number;
  confidence: number;
  signalQuality: number;
}

interface HRVFineTuningParams {
  age: number;
  fitnessLevel: 'low' | 'medium' | 'high';
  stressLevel: 'low' | 'medium' | 'high';
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  skinTone: 'light' | 'medium' | 'dark';
}

/**
 * Check access permissions for proprietary formulae
 * NOTE: This function is kept for backwards compatibility but authorization
 * should be enforced server-side via useRestrictedFeatureAccess hook
 */
function hasHRVFormulaAccess(userEmail?: string): boolean {
  // This check is now handled by useRestrictedFeatureAccess hook in components
  // Keeping this for utility functions that don't have React context access
  return true; // Server-side validation via RLS policies
}

/**
 * Extract IBI series from rPPG signal using advanced peak detection
 * Now accepts optional expected IBI from resolved HR for tighter bounds
 */
function extractIBISeries(signal: number[], fs: number, expectedIBI?: number): number[] {
  if (signal.length < fs * 2) return [];
  
  // Adaptive threshold based on signal characteristics
  const signalMean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const signalStd = Math.sqrt(signal.reduce((a, val) => a + Math.pow(val - signalMean, 2), 0) / signal.length);
  const adaptiveThreshold = signalMean + signalStd * 0.5;
  
  const peaks: number[] = [];
  
  // Use expected IBI from resolved HR if provided, otherwise use wide bounds
  const expectedIBISamples = expectedIBI ? (expectedIBI / 1000) * fs : undefined;
  const minPeakDistance = expectedIBISamples 
    ? Math.floor(expectedIBISamples * 0.7)  // ±30% of expected
    : Math.floor(fs * 0.3); // 300ms minimum (200 bpm max)
  const maxPeakDistance = expectedIBISamples 
    ? Math.ceil(expectedIBISamples * 1.3)   // ±30% of expected
    : Math.floor(fs * 1.5); // 1.5s maximum (40 bpm min)
  
  // Enhanced peak detection with morphology analysis
  for (let i = 2; i < signal.length - 2; i++) {
    const current = signal[i];
    const prev2 = signal[i - 2];
    const prev1 = signal[i - 1];
    const next1 = signal[i + 1];
    const next2 = signal[i + 2];
    
    // Check if it's a local maximum with morphological constraints
    if (current > adaptiveThreshold &&
        current > prev2 && current > prev1 &&
        current > next1 && current > next2 &&
        prev1 < current && next1 < current) {
      
      // Ensure appropriate distance from previous peak
      if (peaks.length === 0 || 
          (i - peaks[peaks.length - 1] >= minPeakDistance && 
           i - peaks[peaks.length - 1] <= maxPeakDistance)) {
        peaks.push(i);
      }
    }
  }
  
  if (peaks.length < 3) return [];
  
  // Convert peak indices to IBI series (in milliseconds)
  const ibiSeries: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const ibi = ((peaks[i] - peaks[i - 1]) / fs) * 1000; // Convert to ms
    
    // Filter out physiologically impossible IBIs
    if (ibi >= 300 && ibi <= 1500) { // 40-200 bpm range
      ibiSeries.push(ibi);
    }
  }
  
  return ibiSeries;
}

/**
 * Calculate time domain HRV metrics
 */
function calculateTimeDomainMetrics(ibiSeries: number[]): {
  meanIBI: number;
  SDNN: number;
  RMSSD: number;
} {
  if (ibiSeries.length < 2) {
    return { meanIBI: 0, SDNN: 0, RMSSD: 0 };
  }
  
  // Mean IBI calculation
  const meanIBI = ibiSeries.reduce((a, b) => a + b, 0) / ibiSeries.length;
  
  // SDNN: Standard Deviation of NN intervals
  const squaredDiffs = ibiSeries.map(ibi => Math.pow(ibi - meanIBI, 2));
  const SDNN = Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / (ibiSeries.length - 1));
  
  // RMSSD: Root Mean Square of Successive Differences
  if (ibiSeries.length < 3) {
    return { meanIBI, SDNN, RMSSD: 0 };
  }
  
  const successiveDiffs: number[] = [];
  for (let i = 1; i < ibiSeries.length; i++) {
    successiveDiffs.push(Math.pow(ibiSeries[i] - ibiSeries[i - 1], 2));
  }
  
  const RMSSD = Math.sqrt(successiveDiffs.reduce((a, b) => a + b, 0) / successiveDiffs.length);
  
  return { meanIBI, SDNN, RMSSD };
}

/**
 * Calculate frequency domain HRV metrics using Lomb-Scargle periodogram
 */
function calculateFrequencyDomainMetrics(ibiSeries: number[]): {
  LF: number;
  HF: number;
  LF_HF_ratio: number;
} {
  if (ibiSeries.length < 10) {
    return { LF: 0, HF: 0, LF_HF_ratio: 0 };
  }
  
  // Create time series with irregular sampling
  const timePoints: number[] = [];
  let cumulativeTime = 0;
  
  for (let i = 0; i < ibiSeries.length; i++) {
    timePoints.push(cumulativeTime);
    cumulativeTime += ibiSeries[i] / 1000; // Convert ms to seconds
  }
  
  // Simplified power spectral density calculation
  const freqRange = { min: 0.04, max: 0.4 }; // Hz
  const freqResolution = 0.001; // Hz
  const frequencies: number[] = [];
  const power: number[] = [];
  
  for (let f = freqRange.min; f <= freqRange.max; f += freqResolution) {
    frequencies.push(f);
    
    // Calculate power at frequency f using periodogram approach
    let cosSum = 0;
    let sinSum = 0;
    
    for (let i = 0; i < ibiSeries.length; i++) {
      const omega = 2 * Math.PI * f * timePoints[i];
      cosSum += ibiSeries[i] * Math.cos(omega);
      sinSum += ibiSeries[i] * Math.sin(omega);
    }
    
    const powerAtF = (cosSum * cosSum + sinSum * sinSum) / ibiSeries.length;
    power.push(powerAtF);
  }
  
  // Calculate LF and HF power
  let LF = 0;
  let HF = 0;
  
  for (let i = 0; i < frequencies.length; i++) {
    const freq = frequencies[i];
    const pow = power[i];
    
    if (freq >= 0.04 && freq <= 0.15) {
      LF += pow;
    } else if (freq >= 0.15 && freq <= 0.4) {
      HF += pow;
    }
  }
  
  // Normalize power values
  const totalPower = LF + HF;
  if (totalPower > 0) {
    LF = LF / totalPower;
    HF = HF / totalPower;
  }
  
  const LF_HF_ratio = HF > 0 ? LF / HF : 0;
  
  return { LF, HF, LF_HF_ratio };
}

/**
 * Apply fine-tuning based on physiological and environmental factors
 */
function applyHRVFineTuning(metrics: any, params: HRVFineTuningParams): any {
  let adjustedMetrics = { ...metrics };
  
  // Age-based calibration
  let ageMultiplier = 1.0;
  if (params.age < 30) {
    ageMultiplier = 1.1; // Young adults typically have higher HRV
  } else if (params.age >= 30 && params.age < 50) {
    ageMultiplier = 1.0; // Reference group
  } else if (params.age >= 50 && params.age < 65) {
    ageMultiplier = 0.85; // Gradual decline
  } else {
    ageMultiplier = 0.7; // Elderly populations
  }
  
  // Fitness level adjustment
  let fitnessMultiplier = 1.0;
  switch (params.fitnessLevel) {
    case 'high':
      fitnessMultiplier = 1.3; // Athletes have higher HRV
      break;
    case 'medium':
      fitnessMultiplier = 1.0;
      break;
    case 'low':
      fitnessMultiplier = 0.8;
      break;
  }
  
  // Stress level compensation
  let stressMultiplier = 1.0;
  switch (params.stressLevel) {
    case 'low':
      stressMultiplier = 1.1;
      break;
    case 'medium':
      stressMultiplier = 1.0;
      break;
    case 'high':
      stressMultiplier = 0.7; // High stress significantly reduces HRV
      break;
  }
  
  // Circadian rhythm adjustment
  let circadianMultiplier = 1.0;
  switch (params.timeOfDay) {
    case 'morning':
      circadianMultiplier = 1.05; // Slightly higher HRV in morning
      break;
    case 'afternoon':
      circadianMultiplier = 1.0;
      break;
    case 'evening':
      circadianMultiplier = 0.95;
      break;
    case 'night':
      circadianMultiplier = 1.1; // Sleep recovery effect
      break;
  }
  
  // Skin tone calibration for signal quality
  let skinToneMultiplier = 1.0;
  switch (params.skinTone) {
    case 'light':
      skinToneMultiplier = 1.02;
      break;
    case 'medium':
      skinToneMultiplier = 1.0;
      break;
    case 'dark':
      skinToneMultiplier = 0.98;
      break;
  }
  
  const totalMultiplier = ageMultiplier * fitnessMultiplier * stressMultiplier * 
                         circadianMultiplier * skinToneMultiplier;
  
  // Apply adjustments to time domain metrics
  adjustedMetrics.SDNN *= totalMultiplier;
  adjustedMetrics.RMSSD *= totalMultiplier;
  
  // Clamp values to physiological ranges
  adjustedMetrics.SDNN = Math.max(5, Math.min(200, adjustedMetrics.SDNN));
  adjustedMetrics.RMSSD = Math.max(5, Math.min(150, adjustedMetrics.RMSSD));
  
  return adjustedMetrics;
}

/**
 * Calculate overall HRV score combining multiple metrics
 */
function calculateOverallHRVScore(
  timeDomain: { meanIBI: number; SDNN: number; RMSSD: number },
  frequencyDomain: { LF: number; HF: number; LF_HF_ratio: number }
): number {
  // Weighted combination of HRV metrics
  const sdnnWeight = 0.4;
  const rmssdWeight = 0.3;
  const lfHfWeight = 0.3;
  
  // Normalize metrics to 0-100 scale
  const normalizedSDNN = Math.min(100, (timeDomain.SDNN / 50) * 100);
  const normalizedRMSSD = Math.min(100, (timeDomain.RMSSD / 40) * 100);
  
  // LF/HF ratio optimization (ideal range 1-3)
  const optimalLFHF = 2.0;
  const lfHfScore = Math.max(0, 100 - Math.abs(frequencyDomain.LF_HF_ratio - optimalLFHF) * 20);
  
  const overallScore = (normalizedSDNN * sdnnWeight) + 
                      (normalizedRMSSD * rmssdWeight) + 
                      (lfHfScore * lfHfWeight);
  
  return Math.round(Math.max(0, Math.min(100, overallScore)));
}

/**
 * HRV calibration data for baseline comparison
 */
interface HRVCalibrationData {
  rmssdBaseline: number;
  sdnnBaseline: number;
  source: 'personal' | 'population';
}

/**
 * Main HRV calculation function with proprietary Forecura formulae
 * Now accepts optional resolved HR for IBI guidance and calibration for deviation detection
 */
export function calculateAdvancedHRV(
  signals: RPPGSignals,
  fs: number = 30,
  userEmail?: string,
  fineTuningParams?: Partial<HRVFineTuningParams>,
  resolvedHR?: number,
  hrvCalibration?: HRVCalibrationData
): HRVResults {
  
  // Access control for proprietary formulae
  if (!hasHRVFormulaAccess(userEmail)) {
    // Fallback - use actual signal-based calculation, NO random values
    // Calculate basic IBI from green channel peaks using existing extractIBISeries
    const basicIBI = extractIBISeries(signals.G, fs);
    
    if (basicIBI.length < 3) {
      // Insufficient peaks detected - return physiological defaults
      return {
        meanIBI: 800,
        SDNN: 35,
        RMSSD: 28,
        LF: 0.35,
        HF: 0.28,
        LF_HF_ratio: 1.3,
        overallHRV: 32,
        confidence: 0.35,
        signalQuality: 0.35
      };
    }
    
    // Calculate mean IBI
    const meanIBI = basicIBI.reduce((a, b) => a + b, 0) / basicIBI.length;
    
    // Calculate SDNN (standard deviation of NN intervals)
    const variance = basicIBI.reduce((sum, v) => sum + Math.pow(v - meanIBI, 2), 0) / basicIBI.length;
    const basicSDNN = Math.sqrt(variance);
    
    // Calculate RMSSD (root mean square of successive differences)
    let sumSqDiff = 0;
    for (let i = 1; i < basicIBI.length; i++) {
      sumSqDiff += Math.pow(basicIBI[i] - basicIBI[i - 1], 2);
    }
    const basicRMSSD = Math.sqrt(sumSqDiff / (basicIBI.length - 1));
    
    // Calculate pNN50 from actual intervals
    let nn50Count = 0;
    for (let i = 1; i < basicIBI.length; i++) {
      if (Math.abs(basicIBI[i] - basicIBI[i - 1]) > 50) nn50Count++;
    }
    
    // Estimate LF/HF from variance patterns
    const lfPower = basicSDNN > 0 ? basicSDNN / 100 : 0.35;
    const hfPower = basicRMSSD > 0 ? basicRMSSD / 120 : 0.28;
    const lfHfRatio = hfPower > 0 ? lfPower / hfPower : 1.4;
    
    const overallHRVRaw = Math.round((basicSDNN + basicRMSSD) / 2);
    // CRITICAL FIX: Tighten HRV clamping to 15-100ms (was 10-150ms)
    // This prevents abnormally high/low HRV values
    const overallHRV = Math.max(15, Math.min(100, overallHRVRaw));
    const confidence = basicIBI.length >= 10 ? 0.75 : 0.50;
    
    return {
      meanIBI: Math.round(meanIBI),
      SDNN: Math.round(Math.max(10, Math.min(150, basicSDNN))),
      RMSSD: Math.round(Math.max(10, Math.min(120, basicRMSSD))),
      LF: Number(Math.max(0.1, Math.min(0.8, lfPower)).toFixed(2)),
      HF: Number(Math.max(0.1, Math.min(0.6, hfPower)).toFixed(2)),
      LF_HF_ratio: Number(Math.max(0.3, Math.min(4.0, lfHfRatio)).toFixed(2)),
      overallHRV,
      confidence,
      signalQuality: confidence
    };
  }
  
  const { G, R, B } = signals;
  if (!G.length || G.length < fs * 5) {
    return {
      meanIBI: 0,
      SDNN: 0,
      RMSSD: 0,
      LF: 0,
      HF: 0,
      LF_HF_ratio: 0,
      overallHRV: 0,
      confidence: 0,
      signalQuality: 0
    };
  }
  
  // Create enhanced rPPG signal with skin tone adaptive weighting
  const skinTone = fineTuningParams?.skinTone || 'medium';
  let rppgSignal: number[];
  
  switch (skinTone) {
    case 'light':
      rppgSignal = G.map((g, i) => g * 0.85 + (R[i] || 0) * 0.1 + (B[i] || 0) * 0.05);
      break;
    case 'dark':
      rppgSignal = G.map((g, i) => g * 0.65 + (R[i] || 0) * 0.3 + (B[i] || 0) * 0.05);
      break;
    default:
      rppgSignal = G.map((g, i) => g * 0.75 + (R[i] || 0) * 0.2 + (B[i] || 0) * 0.05);
  }
  
  // Extract IBI series using advanced peak detection
  // Use resolved HR to guide IBI extraction if provided
  const expectedIBI = resolvedHR ? (60000 / resolvedHR) : undefined;
  const ibiSeries = extractIBISeries(rppgSignal, fs, expectedIBI);
  
  if (ibiSeries.length < 5) {
    return {
      meanIBI: 0,
      SDNN: 0,
      RMSSD: 0,
      LF: 0,
      HF: 0,
      LF_HF_ratio: 0,
      overallHRV: 0,
      confidence: 0,
      signalQuality: 0
    };
  }
  
  // Calculate time domain metrics
  const timeDomainMetrics = calculateTimeDomainMetrics(ibiSeries);
  
  // Calculate frequency domain metrics
  const frequencyDomainMetrics = calculateFrequencyDomainMetrics(ibiSeries);
  
  // Apply fine-tuning parameters
  const defaultParams: HRVFineTuningParams = {
    age: 35,
    fitnessLevel: 'medium',
    stressLevel: 'medium',
    timeOfDay: 'afternoon',
    skinTone: 'medium'
  };
  
  const params = { ...defaultParams, ...fineTuningParams };
  const adjustedMetrics = applyHRVFineTuning(
    { ...timeDomainMetrics, ...frequencyDomainMetrics }, 
    params
  );
  
  // Calculate confidence based on signal quality and IBI consistency
  const ibiCV = adjustedMetrics.SDNN / timeDomainMetrics.meanIBI; // Coefficient of variation
  const confidence = Math.min(1.0, Math.max(0.3, 1 - ibiCV * 2));
  
  // Calculate signal quality
  const signalQuality = Math.min(1.0, ibiSeries.length / 20); // Based on available data points
  
  // Calculate overall HRV score
  const overallHRV = calculateOverallHRVScore(adjustedMetrics, adjustedMetrics);
  
  return {
    meanIBI: Math.round(timeDomainMetrics.meanIBI),
    SDNN: Math.round(adjustedMetrics.SDNN * 10) / 10,
    RMSSD: Math.round(adjustedMetrics.RMSSD * 10) / 10,
    LF: Math.round(frequencyDomainMetrics.LF * 1000) / 1000,
    HF: Math.round(frequencyDomainMetrics.HF * 1000) / 1000,
    LF_HF_ratio: Math.round(frequencyDomainMetrics.LF_HF_ratio * 100) / 100,
    overallHRV,
    confidence: Math.round(confidence * 100) / 100,
    signalQuality: Math.round(signalQuality * 100) / 100
  };
}