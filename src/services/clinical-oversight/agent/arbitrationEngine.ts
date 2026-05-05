/**
 * Arbitration Formulae Engine — 10 Dimension Scoring
 *
 * Each dimension computes a score ∈ [0,1] and an optional hard-fail flag.
 * Deterministic. Interpretable. Conservative (biased toward safety).
 *
 * D1  Physiological Plausibility    (w=0.15)
 * D2  Cross-Signal Consistency      (w=0.10)
 * D3  Threshold Validation          (w=0.10)
 * D4  Trajectory Validation         (w=0.10)
 * D5  Confidence Bounds             (w=0.10)
 * D6  Noise / Artifact Rejection    (w=0.10)
 * D7  Demographic Alignment         (w=0.05)
 * D8  Calibration Integrity         (w=0.10)
 * D9  Context Consistency           (w=0.10)  NEW
 * D10 Graph Coherence               (w=0.10)  NEW
 */

import { ArbitrationDimensionResult, ArbitrationInput, AGENT_VERSION } from './types';

// ─── Helpers ───

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function makeResult(
  dimension: string,
  score: number,
  hardFail: boolean,
  explanation: string
): ArbitrationDimensionResult {
  return {
    dimension,
    score: clamp(score, 0, 1),
    hardFail,
    explanation,
    timestamp: new Date().toISOString(),
    agentVersion: AGENT_VERSION,
  };
}

// ─── Signal Bounds ───

interface SignalBound {
  min: number;
  max: number;
  mid: number;
  range: number;
  hardFailLow?: number;
  hardFailHigh?: number;
}

const SIGNAL_BOUNDS: Record<string, SignalBound> = {
  heartRate:      { min: 40,  max: 180, mid: 75,  range: 140, hardFailLow: 30,  hardFailHigh: 220 },
  systolicBP:     { min: 80,  max: 200, mid: 120, range: 120 },
  diastolicBP:    { min: 50,  max: 120, mid: 80,  range: 70 },
  spO2:           { min: 88,  max: 100, mid: 97,  range: 12,  hardFailLow: 70 },
  respiratoryRate: { min: 8,  max: 30,  mid: 16,  range: 22 },
};

// ─── Clinical Thresholds ───

const CRITICAL_THRESHOLDS: Record<string, { low?: number; high?: number; range: number }> = {
  heartRate:      { low: 50,  high: 120, range: 30 },
  systolicBP:     { low: 90,  high: 180, range: 40 },
  diastolicBP:    { low: 60,  high: 110, range: 25 },
  spO2:           { low: 92,  range: 8 },
  respiratoryRate: { low: 10, high: 25,  range: 10 },
};

// ─── Demographic Norms (age-stratified population means) ───

function getDemographicNorms(age?: number): Record<string, { mean: number; std: number }> {
  if (age !== undefined && age >= 65) {
    return {
      heartRate:  { mean: 72, std: 12 },
      systolicBP: { mean: 135, std: 18 },
      diastolicBP: { mean: 78, std: 10 },
      spO2:       { mean: 95.5, std: 1.5 },
    };
  }
  // General adult
  return {
    heartRate:  { mean: 72, std: 10 },
    systolicBP: { mean: 120, std: 14 },
    diastolicBP: { mean: 80, std: 9 },
    spO2:       { mean: 97, std: 1.2 },
  };
}

// ─── D1: Physiological Plausibility ───

export function scorePhysiologicalPlausibility(input: ArbitrationInput): ArbitrationDimensionResult {
  const est = input.acuVitalEstimates;
  const entries: Array<[string, number | undefined]> = [
    ['heartRate', est.heartRate],
    ['systolicBP', est.systolicBP],
    ['diastolicBP', est.diastolicBP],
    ['spO2', est.spO2],
    ['respiratoryRate', est.respiratoryRate],
  ];

  const available = entries.filter(([, v]) => v !== undefined) as Array<[string, number]>;
  if (available.length === 0) {
    return makeResult('Physiological Plausibility', 0.5, false, 'No signal values available for plausibility check.');
  }

  // Hard fail checks
  if (est.heartRate !== undefined && (est.heartRate < 30 || est.heartRate > 220)) {
    return makeResult('Physiological Plausibility', 0, true,
      `HR ${est.heartRate} bpm is outside absolute physiological bounds (30–220 bpm).`);
  }
  if (est.spO2 !== undefined && est.spO2 < 70) {
    return makeResult('Physiological Plausibility', 0, true,
      `SpO₂ ${est.spO2}% is below absolute physiological minimum (70%).`);
  }

  // Product of per-signal clamped midpoint scores
  let product = 1;
  for (const [key, value] of available) {
    const b = SIGNAL_BOUNDS[key];
    if (!b) continue;
    const sigScore = clamp((b.max - Math.abs(value - b.mid)) / b.range, 0, 1);
    product *= sigScore;
  }

  // Geometric mean to avoid penalizing too harshly
  const score = Math.pow(product, 1 / available.length);

  return makeResult('Physiological Plausibility', score, false,
    `Physiological plausibility score: ${(score * 100).toFixed(0)}% across ${available.length} signal(s).`);
}

// ─── D2: Cross-Signal Consistency ───

export function scoreCrossSignalConsistency(input: ArbitrationInput): ArbitrationDimensionResult {
  const est = input.acuVitalEstimates;
  const deviations: number[] = [];

  // Pair 1: SpO2 low → RR should increase
  if (est.spO2 !== undefined && est.respiratoryRate !== undefined) {
    if (est.spO2 < 94) {
      const expectedRRHigh = est.respiratoryRate >= 14;
      deviations.push(expectedRRHigh ? 0 : 0.6);
    } else {
      deviations.push(0);
    }
  }

  // Pair 2: SpO2 normal + very high RR = suspicious
  if (est.spO2 !== undefined && est.respiratoryRate !== undefined) {
    if (est.spO2 > 97 && est.respiratoryRate > 25) {
      deviations.push(0.4);
    }
  }

  // Pair 3: HR elevated → systolic should trend up
  if (est.heartRate !== undefined && est.systolicBP !== undefined) {
    if (est.heartRate > 100 && est.systolicBP < 100) {
      deviations.push(0.3);
    } else {
      deviations.push(0);
    }
  }

  if (deviations.length === 0) {
    return makeResult('Cross-Signal Consistency', 0.85, false,
      'Insufficient paired signals for cross-signal consistency evaluation.');
  }

  const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
  const score = clamp(1 - avgDeviation, 0, 1);

  return makeResult('Cross-Signal Consistency', score, false,
    `Cross-signal consistency score: ${(score * 100).toFixed(0)}% across ${deviations.length} physiological pair(s).`);
}

// ─── D3: Threshold Validation ───

export function scoreThresholdValidation(input: ArbitrationInput): ArbitrationDimensionResult {
  const est = input.acuVitalEstimates;
  const entries: Array<[string, number | undefined]> = [
    ['heartRate', est.heartRate],
    ['systolicBP', est.systolicBP],
    ['diastolicBP', est.diastolicBP],
    ['spO2', est.spO2],
    ['respiratoryRate', est.respiratoryRate],
  ];

  const available = entries.filter(([, v]) => v !== undefined) as Array<[string, number]>;
  if (available.length === 0) {
    return makeResult('Threshold Validation', 0.7, false, 'No signal values for threshold validation.');
  }

  let criticalBreachCount = 0;
  const scores: number[] = [];

  for (const [key, value] of available) {
    const t = CRITICAL_THRESHOLDS[key];
    if (!t) { scores.push(1); continue; }

    let distanceToThreshold = Infinity;
    if (t.low !== undefined) {
      const d = value - t.low;
      if (d < 0) { criticalBreachCount++; distanceToThreshold = Math.abs(d); }
      else distanceToThreshold = Math.min(distanceToThreshold, d);
    }
    if (t.high !== undefined) {
      const d = t.high - value;
      if (d < 0) { criticalBreachCount++; distanceToThreshold = Math.min(distanceToThreshold, Math.abs(d)); }
      else distanceToThreshold = Math.min(distanceToThreshold, d);
    }

    const sigScore = clamp(1 - (distanceToThreshold < 0 ? Math.abs(distanceToThreshold) : 0) / t.range, 0, 1);
    // Penalize proximity to threshold too
    if (distanceToThreshold < t.range * 0.2 && distanceToThreshold >= 0) {
      scores.push(clamp(0.6 + (distanceToThreshold / (t.range * 0.2)) * 0.4, 0, 1));
    } else {
      scores.push(sigScore);
    }
  }

  // Hard fail: multiple simultaneous critical breaches
  if (criticalBreachCount >= 2) {
    return makeResult('Threshold Validation', 0, true,
      `${criticalBreachCount} critical clinical thresholds breached simultaneously.`);
  }

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return makeResult('Threshold Validation', avg, false,
    `Threshold validation score: ${(avg * 100).toFixed(0)}%; ${criticalBreachCount} critical breach(es).`);
}

// ─── D4: Trajectory Validation ───

export function scoreTrajectoryValidation(input: ArbitrationInput): ArbitrationDimensionResult {
  const est = input.acuVitalEstimates;
  const trend = input.trendHistory;
  const scores: number[] = [];

  function computeTrajectoryScore(history: number[] | undefined, current: number | undefined, allowedVariation: number): number | null {
    if (!history || history.length < 2 || current === undefined) return null;
    const rollingMean = history.slice(-5).reduce((a, b) => a + b, 0) / Math.min(5, history.length);
    const delta = Math.abs(current - rollingMean);
    return Math.exp(-delta / allowedVariation);
  }

  const hrScore = computeTrajectoryScore(trend.hrHistory, est.heartRate, 15);
  if (hrScore !== null) scores.push(hrScore);

  const sysScore = computeTrajectoryScore(trend.systolicHistory, est.systolicBP, 20);
  if (sysScore !== null) scores.push(sysScore);

  const diaScore = computeTrajectoryScore(trend.diastolicHistory, est.diastolicBP, 12);
  if (diaScore !== null) scores.push(diaScore);

  const spo2Score = computeTrajectoryScore(trend.spO2History, est.spO2, 3);
  if (spo2Score !== null) scores.push(spo2Score);

  if (scores.length === 0) {
    return makeResult('Trajectory Validation', 0.75, false,
      'Insufficient trend history for trajectory validation; default score applied.');
  }

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

  // Penalty for sudden spike without prior trend
  if (trend.hrHistory && trend.hrHistory.length >= 3 && est.heartRate !== undefined) {
    const recent = trend.hrHistory.slice(-3);
    const recentStd = Math.sqrt(recent.reduce((s, v) => s + Math.pow(v - recent.reduce((a, b) => a + b, 0) / recent.length, 2), 0) / recent.length);
    const lastDelta = Math.abs(est.heartRate - recent[recent.length - 1]);
    if (recentStd < 5 && lastDelta > 20) {
      // Sudden spike from stable trend
      const penalizedScore = avg * 0.6;
      return makeResult('Trajectory Validation', penalizedScore, false,
        `Sudden spike detected (Δ${lastDelta.toFixed(0)} bpm from stable trend); score penalized.`);
    }
  }

  return makeResult('Trajectory Validation', avg, false,
    `Trajectory validation score: ${(avg * 100).toFixed(0)}% across ${scores.length} parameter(s).`);
}

// ─── D5: Confidence Bounds ───

export function scoreConfidenceBounds(input: ArbitrationInput): ArbitrationDimensionResult {
  const engineConfidence = input.signalQualityScore;
  // Derive context confidence from cohort similarity scores (if available)
  const cohortScores = input.context?.cohortSimilarity?.map(c => c.similarity) ?? [];
  const contextConfidence = cohortScores.length > 0
    ? cohortScores.reduce((a, b) => a + b, 0) / cohortScores.length
    : 1.0;

  // Graph confidence: derive from top risk node importance (inverted — high importance = higher risk = lower confidence)
  let graphConfidence = 1.0;
  if (input.graphInsights?.topRiskNodes && input.graphInsights.topRiskNodes.length > 0) {
    const maxImportance = Math.max(...input.graphInsights.topRiskNodes.map(n => n.importance));
    graphConfidence = clamp(1 - maxImportance * 0.5, 0.3, 1.0);
  }

  const finalConfidence = Math.min(engineConfidence, contextConfidence, graphConfidence);

  if (finalConfidence < 0.4) {
    return makeResult('Confidence Bounds', finalConfidence, true,
      `Final confidence ${(finalConfidence * 100).toFixed(0)}% is below minimum threshold (40%).`);
  }

  return makeResult('Confidence Bounds', finalConfidence, false,
    `Confidence stack — engine: ${(engineConfidence * 100).toFixed(0)}%, context: ${(contextConfidence * 100).toFixed(0)}%, graph: ${(graphConfidence * 100).toFixed(0)}%. Final: ${(finalConfidence * 100).toFixed(0)}%.`);
}

// ─── D6: Noise / Artifact Rejection ───

export function scoreNoiseArtifactRejection(input: ArbitrationInput): ArbitrationDimensionResult {
  const sqi = input.signalQualityScore;

  if (sqi < 0.3) {
    return makeResult('Noise / Artifact Rejection', sqi, true,
      `SQI ${(sqi * 100).toFixed(0)}% is below hard-fail threshold (30%). Signal unreliable.`);
  }

  return makeResult('Noise / Artifact Rejection', sqi, false,
    `Signal quality index: ${(sqi * 100).toFixed(0)}%.`);
}

// ─── D7: Demographic Alignment ───

export function scoreDemographicAlignment(input: ArbitrationInput): ArbitrationDimensionResult {
  const norms = getDemographicNorms(input.patientProfile.age);
  const est = input.acuVitalEstimates;

  const entries: Array<[string, number | undefined]> = [
    ['heartRate', est.heartRate],
    ['systolicBP', est.systolicBP],
    ['diastolicBP', est.diastolicBP],
    ['spO2', est.spO2],
  ];

  const available = entries.filter(([, v]) => v !== undefined) as Array<[string, number]>;
  if (available.length === 0) {
    return makeResult('Demographic Alignment', 0.75, false,
      'No signals available for demographic alignment check.');
  }

  const scores: number[] = [];
  for (const [key, value] of available) {
    const norm = norms[key];
    if (!norm || norm.std === 0) { scores.push(1); continue; }
    const z = (value - norm.mean) / norm.std;
    scores.push(Math.exp(-Math.abs(z)));
  }

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

  const ageNote = input.patientProfile.age !== undefined
    ? ` (age-adjusted: ${input.patientProfile.age}y)`
    : ' (general adult norms)';

  return makeResult('Demographic Alignment', avg, false,
    `Demographic alignment score: ${(avg * 100).toFixed(0)}%${ageNote}.`);
}

// ─── D8: Calibration Integrity ───

export function scoreCalibrationIntegrity(input: ArbitrationInput): ArbitrationDimensionResult {
  const cals = input.calibrationHistory;

  if (cals.length === 0) {
    return makeResult('Calibration Integrity', 0.5, false,
      'No calibration records found; integrity based on population defaults.');
  }

  const sorted = [...cals].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const latest = sorted[0];
  const ageInDays = Math.floor(
    (Date.now() - new Date(latest.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  const MAX_AGE = 30;
  const TOLERANCE = 60; // days until fully degraded

  if (ageInDays > TOLERANCE) {
    return makeResult('Calibration Integrity', 0.2, true,
      `Calibration is ${ageInDays} days old (tolerance: ${TOLERANCE} days); coefficients out of bounds.`);
  }

  // Score degrades linearly after MAX_AGE
  const score = ageInDays <= MAX_AGE
    ? 1.0
    : clamp(1 - (ageInDays - MAX_AGE) / (TOLERANCE - MAX_AGE), 0.2, 1.0);

  // Check if medication changed post-calibration
  const medChangePost = input.medications.some(med => {
    if (med.start_date && new Date(med.start_date) > new Date(latest.created_at)) return true;
    if (med.end_date && new Date(med.end_date) > new Date(latest.created_at)) return true;
    return false;
  });

  const finalScore = medChangePost ? score * 0.7 : score;

  return makeResult('Calibration Integrity', clamp(finalScore, 0, 1), false,
    `Calibration age: ${ageInDays} day(s)${medChangePost ? '; medication change detected post-calibration (−30%)' : ''}.`);
}

// ─── D9: Context Consistency (NEW) ───

export function scoreContextConsistency(input: ArbitrationInput): ArbitrationDimensionResult {
  const profile = input.patientProfile;
  const est = input.acuVitalEstimates;

  const checks: Array<{ value: number; baseline: number; variance: number }> = [];

  if (est.heartRate !== undefined && profile.baselineHR !== undefined && profile.stdDevHR !== undefined && profile.stdDevHR > 0) {
    checks.push({ value: est.heartRate, baseline: profile.baselineHR, variance: profile.stdDevHR * 2 });
  }
  if (est.systolicBP !== undefined && profile.baselineSystolic !== undefined && profile.stdDevSystolic !== undefined && profile.stdDevSystolic > 0) {
    checks.push({ value: est.systolicBP, baseline: profile.baselineSystolic, variance: profile.stdDevSystolic * 2 });
  }
  if (est.diastolicBP !== undefined && profile.baselineDiastolic !== undefined && profile.stdDevDiastolic !== undefined && profile.stdDevDiastolic > 0) {
    checks.push({ value: est.diastolicBP, baseline: profile.baselineDiastolic, variance: profile.stdDevDiastolic * 2 });
  }
  if (est.spO2 !== undefined && profile.baselineSpO2 !== undefined && profile.stdDevSpO2 !== undefined && profile.stdDevSpO2 > 0) {
    checks.push({ value: est.spO2, baseline: profile.baselineSpO2, variance: profile.stdDevSpO2 * 2 });
  }

  if (checks.length === 0) {
    return makeResult('Context Consistency', 0.7, false,
      'No personal baseline data available for context consistency evaluation.');
  }

  const scores = checks.map(c => {
    const delta = Math.abs(c.value - c.baseline);
    return Math.exp(-delta / c.variance);
  });

  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

  return makeResult('Context Consistency', avg, false,
    `Context consistency score: ${(avg * 100).toFixed(0)}% across ${checks.length} baseline comparison(s).`);
}

// ─── D10: Graph Coherence (NEW) ───

export function scoreGraphCoherence(input: ArbitrationInput): ArbitrationDimensionResult {
  const insights = input.graphInsights;

  if (!insights || insights.riskPaths.length === 0) {
    return makeResult('Graph Coherence', 0.75, false,
      'No graph insights available; default coherence score applied.');
  }

  // Classify paths as supporting or conflicting based on weight direction
  let supportScore = 0;
  let conflictScore = 0;

  for (const path of insights.riskPaths) {
    // High-weight paths with consistent relations → supporting
    // Paths where weight is negative or relation is 'inhibits'/'conflicts' → conflicting
    const isConflicting = path.relations.some(r =>
      r.includes('inhibit') || r.includes('conflict') || r.includes('opposes')
    );

    if (isConflicting) {
      conflictScore += Math.abs(path.totalWeight);
    } else {
      supportScore += path.totalWeight;
    }
  }

  const epsilon = 0.001;
  const score = supportScore / (supportScore + conflictScore + epsilon);

  // Hard fail: conflict outweighs support
  if (conflictScore > supportScore && conflictScore > 0) {
    return makeResult('Graph Coherence', score, true,
      `Graph conflict score (${conflictScore.toFixed(2)}) exceeds support score (${supportScore.toFixed(2)}); physiological coherence not confirmed.`);
  }

  return makeResult('Graph Coherence', clamp(score, 0, 1), false,
    `Graph coherence: support=${supportScore.toFixed(2)}, conflict=${conflictScore.toFixed(2)}, score=${(score * 100).toFixed(0)}%.`);
}

// ─── Run All Dimensions ───

export function computeAllDimensions(input: ArbitrationInput): ArbitrationDimensionResult[] {
  return [
    scorePhysiologicalPlausibility(input),
    scoreCrossSignalConsistency(input),
    scoreThresholdValidation(input),
    scoreTrajectoryValidation(input),
    scoreConfidenceBounds(input),
    scoreNoiseArtifactRejection(input),
    scoreDemographicAlignment(input),
    scoreCalibrationIntegrity(input),
    scoreContextConsistency(input),
    scoreGraphCoherence(input),
  ];
}
