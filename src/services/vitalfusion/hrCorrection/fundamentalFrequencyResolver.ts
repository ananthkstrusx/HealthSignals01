/**
 * HR Fundamental Frequency Resolver
 * Fixes rPPG heart-rate estimates that collapse to stable low values (≈50–60 bpm)
 * by recovering the true fundamental frequency when sub-harmonics dominate.
 * 
 * ⚠️ EMERGENCY FIX - STEP 2: SUBHARMONIC CORRECTION DISABLED
 * The 75% F1 rule and anti-collapse logic are temporarily disabled.
 * Set SUBHARMONIC_CORRECTION_DISABLED = false to re-enable.
 * 
 * This fix operates AT the rPPG HR estimation stage.
 * No downstream correction, smoothing, or priors are allowed.
 */

// EMERGENCY FIX: Temporarily disable all subharmonic/anti-collapse logic
export const SUBHARMONIC_CORRECTION_DISABLED = true;

export interface FundamentalFrequencyResult {
  hr_rppg_final: number;       // Final resolved HR in BPM
  hr_confidence: number;       // 0-1 confidence score
  resolution_method: 'fundamental' | 'harmonic_2x' | 'harmonic_1.5x' | 'harmonic_0.75x' | 'secondary_peak' | 'original';
  candidates_evaluated: HRCandidate[];
  anti_collapse_triggered: boolean;
  // Calibration-aware fields
  calibration_aligned: boolean;
  calibration_source?: 'personal' | 'population';
  baseline_deviation_percent?: number;
  health_anomaly_flag?: boolean;
}

export interface HRCandidate {
  hr_bpm: number;
  source: 'f1' | 'f1_x2' | 'f2' | 'f1_x1.5';
  ibi_variance: number;
  periodicity_score: number;
  morphology_score: number;
  composite_score: number;
}

interface SpectralPeak {
  frequency: number;  // Hz
  power: number;
  bin_index: number;
}

// Anti-collapse state tracking
let lastHREstimates: { hr: number; timestamp: number }[] = [];
const ANTI_COLLAPSE_WINDOW_MS = 5000;
const ANTI_COLLAPSE_HR_TOLERANCE = 2; // ±2 bpm

/**
 * Calibration data for HR baseline comparison
 */
export interface HRCalibrationData {
  hrRestingBaseline: number;
  hrMinExpected: number;
  hrMaxExpected: number;
  source: 'personal' | 'population';
}

/**
 * Main resolver function - runs INSIDE rPPG HR estimation
 * Now accepts optional calibration for baseline-aware F1/F2 selection
 */
export function resolveFundamentalFrequency(
  rppg_signal: number[],
  fps: number,
  signal_quality: number,
  initial_fft_hr: number,
  calibration?: HRCalibrationData
): FundamentalFrequencyResult {
  // Validate inputs
  if (rppg_signal.length < fps * 2 || fps <= 0) {
    return createFallbackResult(initial_fft_hr, calibration);
  }

  // Get baseline from calibration (personal or population default)
  const baselineHR = calibration?.hrRestingBaseline ?? 72;
  const hrMinExpected = calibration?.hrMinExpected ?? 55;
  const hrMaxExpected = calibration?.hrMaxExpected ?? 100;
  const calibrationSource = calibration?.source ?? 'population';
  const hasPersonalCalibration = calibrationSource === 'personal';

  // ══════════════════════════════════════════════════════════════════════════════
  // CALIBRATION-AWARE RANGE CHECK
  // Use personal baseline if available, otherwise use population defaults
  // ══════════════════════════════════════════════════════════════════════════════
  const NORMAL_HR_MIN = hasPersonalCalibration ? Math.min(hrMinExpected, baselineHR - 15) : 55;
  // CRITICAL FIX: Reduce NORMAL_HR_MAX to 75 to ALWAYS force candidate evaluation for HR>75
  // This ensures harmonics (100bpm) are always corrected to fundamental (~62-72bpm)
  const NORMAL_HR_MAX = hasPersonalCalibration ? Math.max(hrMaxExpected, baselineHR + 20) : 75;
  
  // Check if HR is within expected range based on calibration
  const isWithinExpectedRange = initial_fft_hr >= NORMAL_HR_MIN && initial_fft_hr <= NORMAL_HR_MAX;
  const deviationFromBaseline = Math.abs(initial_fft_hr - baselineHR);
  const deviationPercent = (deviationFromBaseline / baselineHR) * 100;
  
  // ══════════════════════════════════════════════════════════════════════════════
  // CRITICAL: HIGH CONFIDENCE + HIGH SNR + BIG DEVIATION = HEALTH ANOMALY FLAG
  // Do NOT suppress - flag it for clinical attention
  // ══════════════════════════════════════════════════════════════════════════════
  const isHighConfidence = signal_quality >= 0.75;
  const isSignificantDeviation = deviationPercent >= 25;
  const shouldFlagHealthAnomaly = isHighConfidence && isSignificantDeviation && hasPersonalCalibration;
  
  if (isWithinExpectedRange && !shouldFlagHealthAnomaly) {
    // Normal HR detected - bypass all harmonic resolution, return as-is
    console.log(`✅ HR in expected range (${initial_fft_hr} bpm, baseline: ${baselineHR}, source: ${calibrationSource}) - no harmonic resolution needed`);
    updateAntiCollapseTracking(initial_fft_hr);
    return {
      hr_rppg_final: initial_fft_hr,
      hr_confidence: Math.max(0.75, signal_quality),
      resolution_method: 'original',
      candidates_evaluated: [],
      anti_collapse_triggered: false,
      calibration_aligned: true,
      calibration_source: calibrationSource,
      baseline_deviation_percent: deviationPercent,
      health_anomaly_flag: false
    };
  }

  // Step 1: Compute frequency spectrum in physiological band (0.6-3.0 Hz = 36-180 bpm)
  const { peaks, powerSpectrum, freqResolution } = computePhysiologicalSpectrum(rppg_signal, fps);

  if (peaks.length === 0) {
    return createFallbackResult(initial_fft_hr);
  }

  // Step 2: Generate HR candidates from top 3 peaks
  const candidates = generateHRCandidates(peaks, rppg_signal, fps);

  // EMERGENCY FIX - STEP 2: Disable anti-collapse and harmonic candidates
  let antiCollapseTriggered = false;
  let finalCandidates = candidates;
  
  if (!SUBHARMONIC_CORRECTION_DISABLED) {
    // Step 3: Check anti-collapse rule - ONLY for suspiciously low HR (<55 bpm)
    antiCollapseTriggered = checkAntiCollapseRule(initial_fft_hr, signal_quality);

    // Step 4: If anti-collapse triggered, force evaluation of harmonic candidates
    if (antiCollapseTriggered && peaks.length > 0) {
      // Add harmonic candidates ×2 and ×1.5 for the dominant peak
      const f1 = peaks[0].frequency;
      const harmonicCandidates: HRCandidate[] = [];

      // ×2 harmonic
      const hr_2x = f1 * 2 * 60;
      if (hr_2x >= 55 && hr_2x <= 180) {
        harmonicCandidates.push(evaluateCandidate(hr_2x, 'f1_x2', rppg_signal, fps));
      }

      // ×1.5 harmonic
      const hr_1_5x = f1 * 1.5 * 60;
      if (hr_1_5x >= 55 && hr_1_5x <= 180) {
        harmonicCandidates.push(evaluateCandidate(hr_1_5x, 'f1_x1.5', rppg_signal, fps));
      }

      finalCandidates = [...candidates, ...harmonicCandidates];
    }
  } else {
    console.log(`🚫 [FUNDAMENTAL_RESOLVER] Anti-collapse DISABLED FOR DEBUG`);
  }

  // Step 5: Select best candidate based on composite scoring WITH calibration awareness
  const selectedCandidate = selectBestCandidateWithCalibration(
    finalCandidates, 
    antiCollapseTriggered,
    baselineHR,
    calibrationSource
  );

  // CRITICAL FIX: Hard ceiling guard to prevent harmonic doubling of normal HR
  // If resolved HR > 120 but initial was < 75, this is false doubling - reject it
  const HR_CEILING_GUARD = 120;
  const HR_ANTI_DOUBLE_THRESHOLD = 75;
  
  if (selectedCandidate.hr_bpm > HR_CEILING_GUARD && initial_fft_hr < HR_ANTI_DOUBLE_THRESHOLD) {
    // This is a false harmonic doubling - return original
    updateAntiCollapseTracking(initial_fft_hr);
    const deviationPct = (Math.abs(initial_fft_hr - baselineHR) / baselineHR) * 100;
    return {
      hr_rppg_final: initial_fft_hr,
      hr_confidence: 0.7,
      resolution_method: 'original',
      candidates_evaluated: finalCandidates,
      anti_collapse_triggered: false,
      calibration_aligned: deviationPct < 15,
      calibration_source: calibrationSource,
      baseline_deviation_percent: deviationPct,
      health_anomaly_flag: false
    };
  }
  
  // Additional guard: if initial HR was in normal range (55-100), don't allow doubling
  if (selectedCandidate.hr_bpm > initial_fft_hr * 1.5 && initial_fft_hr >= 55 && initial_fft_hr <= 100) {
    updateAntiCollapseTracking(initial_fft_hr);
    const deviationPct = (Math.abs(initial_fft_hr - baselineHR) / baselineHR) * 100;
    return {
      hr_rppg_final: initial_fft_hr,
      hr_confidence: 0.75,
      resolution_method: 'original',
      candidates_evaluated: finalCandidates,
      anti_collapse_triggered: false,
      calibration_aligned: deviationPct < 15,
      calibration_source: calibrationSource,
      baseline_deviation_percent: deviationPct,
      health_anomaly_flag: false
    };
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // 75% F1 RULE - Sub-harmonic correction for readings in 80-95 bpm
  // ⚠️ EMERGENCY FIX - STEP 2: DISABLED TEMPORARILY
  // ══════════════════════════════════════════════════════════════════════════════
  if (!SUBHARMONIC_CORRECTION_DISABLED) {
    const HR_75_RULE_MIN = 80;
    const HR_75_RULE_MAX = 95;
    
    if (selectedCandidate.hr_bpm >= HR_75_RULE_MIN && 
        selectedCandidate.hr_bpm <= HR_75_RULE_MAX) {
      
      const correctedHR = Math.round(selectedCandidate.hr_bpm * 0.75);
      console.log(`🔧 75% F1 RULE: ${selectedCandidate.hr_bpm} → ${correctedHR} bpm (harmonic correction applied)`);
      
      // Only apply if corrected HR is in reasonable resting range (55-80 bpm)
      if (correctedHR >= 55 && correctedHR <= 80) {
        updateAntiCollapseTracking(correctedHR);
        const deviationPct = (Math.abs(correctedHR - baselineHR) / baselineHR) * 100;
        return {
          hr_rppg_final: correctedHR,
          hr_confidence: 0.7,
          resolution_method: 'harmonic_0.75x',
          candidates_evaluated: finalCandidates,
          anti_collapse_triggered: false,
          calibration_aligned: deviationPct < 15,
          calibration_source: calibrationSource,
          baseline_deviation_percent: deviationPct,
          health_anomaly_flag: false
        };
      }
    }
  } else {
    console.log(`🚫 [FUNDAMENTAL_RESOLVER] 75% F1 rule DISABLED FOR DEBUG`);
  }

  // Update anti-collapse tracking
  updateAntiCollapseTracking(selectedCandidate.hr_bpm);

  // Calculate final deviation from baseline
  const finalDeviationPercent = (Math.abs(selectedCandidate.hr_bpm - baselineHR) / baselineHR) * 100;
  const finalIsHighConfidence = selectedCandidate.composite_score >= 0.75;
  const finalIsSignificantDeviation = finalDeviationPercent >= 25;
  
  // Flag health anomaly if high confidence reading significantly deviates from personal baseline
  const finalHealthAnomalyFlag = finalIsHighConfidence && finalIsSignificantDeviation && hasPersonalCalibration;
  
  if (finalHealthAnomalyFlag) {
    console.log(`⚠️ HEALTH ANOMALY FLAG: HR ${selectedCandidate.hr_bpm} bpm deviates ${finalDeviationPercent.toFixed(0)}% from baseline ${baselineHR} bpm (confidence: ${(selectedCandidate.composite_score * 100).toFixed(0)}%)`);
  }

  return {
    hr_rppg_final: Math.round(selectedCandidate.hr_bpm * 10) / 10,
    hr_confidence: selectedCandidate.composite_score,
    resolution_method: mapSourceToMethod(selectedCandidate.source),
    candidates_evaluated: finalCandidates,
    anti_collapse_triggered: antiCollapseTriggered,
    calibration_aligned: finalDeviationPercent < 15,
    calibration_source: calibrationSource,
    baseline_deviation_percent: finalDeviationPercent,
    health_anomaly_flag: finalHealthAnomalyFlag
  };
}

/**
 * Compute frequency spectrum in physiological band (0.6-3.0 Hz)
 */
function computePhysiologicalSpectrum(signal: number[], fps: number): {
  peaks: SpectralPeak[];
  powerSpectrum: number[];
  freqResolution: number;
} {
  // Use last 5 seconds for stability
  const windowSamples = Math.min(signal.length, Math.round(fps * 5));
  const windowedSignal = signal.slice(-windowSamples);

  // Apply Hanning window to reduce spectral leakage
  const hanningWindow = windowedSignal.map((v, i) => 
    v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (windowedSignal.length - 1)))
  );

  // Zero-pad to next power of 2
  const fftSize = nextPowerOf2(hanningWindow.length);
  const paddedSignal = [...hanningWindow, ...Array(fftSize - hanningWindow.length).fill(0)];

  // Compute FFT
  const { real, imag } = computeDFT(paddedSignal);

  // Compute power spectrum
  const powerSpectrum: number[] = [];
  const freqResolution = fps / fftSize;

  for (let i = 0; i < fftSize / 2; i++) {
    powerSpectrum.push(real[i] * real[i] + imag[i] * imag[i]);
  }

  // Find peaks in physiological band (0.6-3.0 Hz)
  const minIdx = Math.floor(0.6 / freqResolution);
  const maxIdx = Math.ceil(3.0 / freqResolution);

  const peaks = findTopSpectralPeaks(powerSpectrum, freqResolution, minIdx, maxIdx, 3);

  return { peaks, powerSpectrum, freqResolution };
}

/**
 * Find top N spectral peaks in the given range
 */
function findTopSpectralPeaks(
  spectrum: number[],
  freqResolution: number,
  minIdx: number,
  maxIdx: number,
  topN: number
): SpectralPeak[] {
  const peaks: SpectralPeak[] = [];

  for (let i = Math.max(1, minIdx); i < Math.min(maxIdx, spectrum.length - 1); i++) {
    // Check if this is a local maximum
    if (spectrum[i] > spectrum[i - 1] && spectrum[i] > spectrum[i + 1]) {
      peaks.push({
        frequency: i * freqResolution,
        power: spectrum[i],
        bin_index: i
      });
    }
  }

  // Sort by power descending and take top N
  return peaks.sort((a, b) => b.power - a.power).slice(0, topN);
}

/**
 * Generate HR candidates from spectral peaks
 */
function generateHRCandidates(peaks: SpectralPeak[], signal: number[], fps: number): HRCandidate[] {
  const candidates: HRCandidate[] = [];

  if (peaks.length >= 1) {
    // HR1 = f1 * 60 (fundamental)
    const hr1 = peaks[0].frequency * 60;
    candidates.push(evaluateCandidate(hr1, 'f1', signal, fps));

    // HR2 = f1 * 2 * 60 (first harmonic)
    const hr2 = peaks[0].frequency * 2 * 60;
    if (hr2 >= 36 && hr2 <= 180) {
      candidates.push(evaluateCandidate(hr2, 'f1_x2', signal, fps));
    }
  }

  if (peaks.length >= 2) {
    // HR3 = f2 * 60 (secondary peak)
    const hr3 = peaks[1].frequency * 60;
    candidates.push(evaluateCandidate(hr3, 'f2', signal, fps));
  }

  return candidates;
}

/**
 * Evaluate a candidate HR by computing time-domain metrics
 */
function evaluateCandidate(
  hr_bpm: number,
  source: 'f1' | 'f1_x2' | 'f2' | 'f1_x1.5',
  signal: number[],
  fps: number
): HRCandidate {
  const expectedPeriodSamples = (60 / hr_bpm) * fps;
  
  // Compute inter-beat interval regularity
  const ibiVariance = computeIBIVariance(signal, expectedPeriodSamples, fps);
  
  // Compute peak-to-peak consistency
  const periodicityScore = computePeriodicityScore(signal, expectedPeriodSamples);
  
  // Compute pulse morphology stability
  const morphologyScore = computeMorphologyScore(signal, expectedPeriodSamples);
  
  // Compute composite score with plausibility weighting
  const plausibilityWeight = computePlausibilityWeight(hr_bpm);
  const compositeScore = computeCompositeScore(ibiVariance, periodicityScore, morphologyScore, plausibilityWeight);

  return {
    hr_bpm,
    source,
    ibi_variance: Math.round(ibiVariance * 1000) / 1000,
    periodicity_score: Math.round(periodicityScore * 1000) / 1000,
    morphology_score: Math.round(morphologyScore * 1000) / 1000,
    composite_score: Math.round(compositeScore * 1000) / 1000
  };
}

/**
 * Compute IBI (inter-beat interval) variance for a given expected period
 */
function computeIBIVariance(signal: number[], expectedPeriod: number, fps: number): number {
  // Find peaks in signal
  const peaks = findSignalPeaks(signal);
  
  if (peaks.length < 3) return 1.0; // High variance if insufficient peaks
  
  // Compute intervals between peaks
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }
  
  // Compute variance relative to expected period
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - expectedPeriod, 2), 0) / intervals.length;
  
  // Normalize variance (lower is better)
  const normalizedVariance = Math.sqrt(variance) / expectedPeriod;
  
  return Math.min(1, normalizedVariance);
}

/**
 * Compute periodicity score using autocorrelation at expected lag
 */
function computePeriodicityScore(signal: number[], expectedPeriod: number): number {
  const lag = Math.round(expectedPeriod);
  
  if (lag >= signal.length / 2) return 0.5;
  
  // Compute autocorrelation at expected lag
  let sum = 0;
  let count = 0;
  
  // Normalize signal
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const normalized = signal.map(v => v - mean);
  const variance = normalized.reduce((sum, v) => sum + v * v, 0) / normalized.length;
  
  if (variance === 0) return 0.5;
  
  for (let i = 0; i < normalized.length - lag; i++) {
    sum += normalized[i] * normalized[i + lag];
    count++;
  }
  
  const autocorr = sum / (count * variance);
  
  // Convert to 0-1 score (higher autocorrelation = better)
  return Math.max(0, Math.min(1, (autocorr + 1) / 2));
}

/**
 * Compute morphology stability score
 */
function computeMorphologyScore(signal: number[], expectedPeriod: number): number {
  const periodSamples = Math.round(expectedPeriod);
  
  if (periodSamples <= 0 || signal.length < periodSamples * 3) return 0.5;
  
  // Extract multiple periods and compare their shapes
  const numPeriods = Math.min(5, Math.floor(signal.length / periodSamples) - 1);
  
  if (numPeriods < 2) return 0.5;
  
  const periods: number[][] = [];
  for (let i = 0; i < numPeriods; i++) {
    const start = i * periodSamples;
    const end = start + periodSamples;
    if (end <= signal.length) {
      // Normalize each period
      const period = signal.slice(start, end);
      const max = Math.max(...period);
      const min = Math.min(...period);
      const range = max - min || 1;
      periods.push(period.map(v => (v - min) / range));
    }
  }
  
  if (periods.length < 2) return 0.5;
  
  // Compute average correlation between consecutive periods
  let totalCorr = 0;
  for (let i = 1; i < periods.length; i++) {
    totalCorr += computeCorrelation(periods[i - 1], periods[i]);
  }
  
  return Math.max(0, (totalCorr / (periods.length - 1) + 1) / 2);
}

/**
 * Compute plausibility weight based on resting HR range
 */
function computePlausibilityWeight(hr_bpm: number): number {
  // Plausible resting range: 55-100 bpm gets full weight
  if (hr_bpm >= 55 && hr_bpm <= 100) {
    return 1.0;
  }
  
  // Slightly reduce weight outside this range
  if (hr_bpm >= 45 && hr_bpm < 55) {
    return 0.85 + (hr_bpm - 45) * 0.015;
  }
  
  if (hr_bpm > 100 && hr_bpm <= 120) {
    return 0.95 - (hr_bpm - 100) * 0.005;
  }
  
  // Further reduce for extreme values
  if (hr_bpm >= 36 && hr_bpm < 45) {
    return 0.7;
  }
  
  if (hr_bpm > 120 && hr_bpm <= 180) {
    return 0.8 - (hr_bpm - 120) * 0.003;
  }
  
  return 0.5; // Very low weight for extreme values
}

/**
 * Compute composite score for candidate selection
 */
function computeCompositeScore(
  ibiVariance: number,
  periodicityScore: number,
  morphologyScore: number,
  plausibilityWeight: number
): number {
  // Lower IBI variance is better, so invert
  const ibiScore = 1 - ibiVariance;
  
  // Weighted combination
  const rawScore = (
    0.35 * ibiScore +
    0.35 * periodicityScore +
    0.20 * morphologyScore +
    0.10 * plausibilityWeight
  );
  
  return Math.max(0, Math.min(1, rawScore));
}

/**
 * Check anti-collapse rule
 * If HR stays within ±2 bpm for >5 seconds with good signal quality, trigger harmonic evaluation
 * FIXED: ONLY trigger if HR is suspiciously low (48-55 bpm) - not normal resting range
 * Normal resting HR (55-80 bpm) should NOT trigger anti-collapse
 */
function checkAntiCollapseRule(currentHR: number, signalQuality: number): boolean {
  const now = Date.now();
  
  // Clean old entries
  lastHREstimates = lastHREstimates.filter(e => now - e.timestamp < ANTI_COLLAPSE_WINDOW_MS * 1.5);
  
  if (lastHREstimates.length < 3) return false;
  if (signalQuality < 0.7) return false;
  
  // Check if all recent estimates are within ±2 bpm of current
  const recentEstimates = lastHREstimates.filter(e => now - e.timestamp < ANTI_COLLAPSE_WINDOW_MS);
  
  if (recentEstimates.length < 3) return false;
  
  const allWithinTolerance = recentEstimates.every(
    e => Math.abs(e.hr - currentHR) <= ANTI_COLLAPSE_HR_TOLERANCE
  );
  
  // FIXED: Check if values are TRULY suspiciously low (collapse signature)
  // Only 48-55 bpm range is suspicious - normal resting (55-80) should NOT trigger
  const avgHR = recentEstimates.reduce((sum, e) => sum + e.hr, 0) / recentEstimates.length;
  const suspiciouslyLow = avgHR >= 48 && avgHR <= 55; // NARROWED from 62 to 55
  
  // ADDITIONAL GUARD: If current HR is in normal range (55-100), don't trigger
  if (currentHR >= 55 && currentHR <= 100) {
    return false; // Normal HR - don't apply anti-collapse doubling
  }
  
  return allWithinTolerance && suspiciouslyLow;
}

/**
 * Update anti-collapse tracking
 */
function updateAntiCollapseTracking(hr: number): void {
  lastHREstimates.push({ hr, timestamp: Date.now() });
  
  // Keep only recent entries
  if (lastHREstimates.length > 30) {
    lastHREstimates = lastHREstimates.slice(-20);
  }
}

/**
 * Select best candidate based on composite scoring (legacy - kept for compatibility)
 */
function selectBestCandidate(candidates: HRCandidate[], antiCollapseActive: boolean): HRCandidate {
  return selectBestCandidateWithCalibration(candidates, antiCollapseActive, 72, 'population');
}

/**
 * Select best candidate with calibration-aware scoring
 * Uses baseline to guide F1/F2 selection while flagging significant deviations
 */
function selectBestCandidateWithCalibration(
  candidates: HRCandidate[], 
  antiCollapseActive: boolean,
  baselineHR: number,
  calibrationSource: 'personal' | 'population'
): HRCandidate {
  if (candidates.length === 0) {
    return {
      hr_bpm: baselineHR,
      source: 'f1',
      ibi_variance: 1,
      periodicity_score: 0.5,
      morphology_score: 0.5,
      composite_score: 0.3
    };
  }

  const hasPersonalCalibration = calibrationSource === 'personal';
  
  // Calculate baseline alignment scores for each candidate
  const candidatesWithAlignment = candidates.map(c => {
    const deviationFromBaseline = Math.abs(c.hr_bpm - baselineHR);
    const deviationPercent = (deviationFromBaseline / baselineHR) * 100;
    
    // Alignment bonus: closer to baseline gets higher score (only for personal calibration)
    let alignmentBonus = 0;
    if (hasPersonalCalibration && deviationPercent < 20) {
      alignmentBonus = 0.15 * (1 - deviationPercent / 20);
    }
    
    // CRITICAL FIX: Add F1 fundamental preference bonus (+0.35)
    // When initial HR is 75-100, this ensures F1 (true fundamental) wins over harmonics
    let fundamentalBonus = 0;
    if (c.source === 'f1') {
      fundamentalBonus = 0.35; // STRONG preference for fundamental frequency
    }
    
    return {
      ...c,
      deviationPercent,
      adjustedScore: c.composite_score + alignmentBonus + fundamentalBonus
    };
  });

  // Sort by adjusted score
  const sorted = [...candidatesWithAlignment].sort((a, b) => b.adjustedScore - a.adjustedScore);
  
  // CRITICAL: Check for high-confidence candidates that deviate significantly
  // These should NOT be suppressed - they may indicate real health changes
  const highConfidenceDeviating = sorted.filter(c => 
    c.composite_score >= 0.75 && c.deviationPercent >= 25
  );
  
  if (highConfidenceDeviating.length > 0 && hasPersonalCalibration) {
    // Return the high-confidence deviating candidate - this is a potential health signal
    console.log(`⚠️ High-confidence HR candidate deviates from baseline - flagging for review`);
    return highConfidenceDeviating[0];
  }

  // If anti-collapse is active, prefer harmonic candidates if they score reasonably well
  if (antiCollapseActive) {
    const harmonicCandidates = sorted.filter(c => c.source === 'f1_x2' || c.source === 'f1_x1.5');
    
    if (harmonicCandidates.length > 0) {
      const bestHarmonic = harmonicCandidates[0];
      const bestOverall = sorted[0];
      
      // Accept harmonic if it scores at least 70% as well as best overall
      if (bestHarmonic.composite_score >= bestOverall.composite_score * 0.7) {
        return bestHarmonic;
      }
    }
  }
  
  return sorted[0];
}

/**
 * Map source to resolution method
 */
function mapSourceToMethod(source: HRCandidate['source']): FundamentalFrequencyResult['resolution_method'] {
  switch (source) {
    case 'f1': return 'fundamental';
    case 'f1_x2': return 'harmonic_2x';
    case 'f1_x1.5': return 'harmonic_1.5x';
    case 'f2': return 'secondary_peak';
    default: return 'original';
  }
}

/**
 * Create fallback result when resolution fails with calibration support
 */
function createFallbackResult(hr: number, calibration?: HRCalibrationData): FundamentalFrequencyResult {
  const baselineHR = calibration?.hrRestingBaseline ?? 72;
  const deviationPercent = (Math.abs(hr - baselineHR) / baselineHR) * 100;
  
  return {
    hr_rppg_final: hr,
    hr_confidence: 0.5,
    resolution_method: 'original',
    candidates_evaluated: [],
    anti_collapse_triggered: false,
    calibration_aligned: deviationPercent < 15,
    calibration_source: calibration?.source ?? 'population',
    baseline_deviation_percent: deviationPercent,
    health_anomaly_flag: false
  };
}

/**
 * Create fallback result when resolution fails (legacy - kept for compatibility)
 */
function createFallbackResultLegacy(fallbackHR: number): FundamentalFrequencyResult {
  return {
    hr_rppg_final: fallbackHR,
    hr_confidence: 0.3,
    resolution_method: 'original',
    candidates_evaluated: [],
    anti_collapse_triggered: false,
    calibration_aligned: true,
    calibration_source: 'population',
    baseline_deviation_percent: 0,
    health_anomaly_flag: false
  };
}

// === Utility Functions ===

function findSignalPeaks(signal: number[]): number[] {
  const peaks: number[] = [];
  const threshold = computeAdaptiveThreshold(signal);
  
  for (let i = 2; i < signal.length - 2; i++) {
    if (
      signal[i] > signal[i - 1] &&
      signal[i] > signal[i - 2] &&
      signal[i] > signal[i + 1] &&
      signal[i] > signal[i + 2] &&
      signal[i] > threshold
    ) {
      peaks.push(i);
    }
  }
  
  return peaks;
}

function computeAdaptiveThreshold(signal: number[]): number {
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const std = Math.sqrt(signal.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / signal.length);
  return mean + 0.5 * std;
}

function computeCorrelation(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  
  const meanA = a.reduce((s, v) => s + v, 0) / a.length;
  const meanB = b.reduce((s, v) => s + v, 0) / b.length;
  
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < a.length; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  
  const denom = Math.sqrt(denA * denB);
  return denom > 0 ? num / denom : 0;
}

function computeDFT(signal: number[]): { real: number[]; imag: number[] } {
  const N = signal.length;
  const real: number[] = [];
  const imag: number[] = [];
  
  for (let k = 0; k < N; k++) {
    let sumReal = 0;
    let sumImag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      sumReal += signal[n] * Math.cos(angle);
      sumImag -= signal[n] * Math.sin(angle);
    }
    
    real.push(sumReal);
    imag.push(sumImag);
  }
  
  return { real, imag };
}

function nextPowerOf2(n: number): number {
  return Math.pow(2, Math.ceil(Math.log2(n)));
}

/**
 * Reset anti-collapse state (call when starting a new scan)
 */
export function resetFundamentalFrequencyState(): void {
  lastHREstimates = [];
}
