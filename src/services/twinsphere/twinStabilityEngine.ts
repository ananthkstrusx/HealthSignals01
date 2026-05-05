/**
 * TwinSphere™ Twin Stability Engine
 * Manages longitudinal consistency, monotonicity, and damping
 */

import {
  Observation,
  TwinStabilityMetrics,
  StabilityState,
  TwinExplainability,
  TwinFeedbackMetrics,
  BiasAwareBehavior,
  OutputParameter
} from '@/types/twinSphereGovernance';
import { 
  getStabilityRequirements, 
  checkMonotonicity,
  canUpdateTwinParameter,
  getGovernancePolicies 
} from '@/services/twinsphere/twinGovernanceBridge';

/**
 * Calculate rolling average with damping
 */
export function calculateDampedRollingAverage(
  values: number[],
  windowSize: number,
  dampingFactor: number
): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];
  
  const recentValues = values.slice(-windowSize);
  
  // Apply exponential damping - more recent values have higher weight
  let weightedSum = 0;
  let totalWeight = 0;
  
  recentValues.forEach((value, index) => {
    const weight = Math.pow(dampingFactor, recentValues.length - 1 - index);
    weightedSum += value * weight;
    totalWeight += weight;
  });
  
  return weightedSum / totalWeight;
}

/**
 * Check if observations are consistent (≥3 rule)
 */
export function requireConsistentObservations(
  observations: Observation[],
  minCount: number,
  consistencyThreshold: number
): { consistent: boolean; consistencyScore: number } {
  if (observations.length < minCount) {
    return { consistent: false, consistencyScore: 0 };
  }
  
  const recentObs = observations.slice(-minCount);
  const values = recentObs.map(o => o.value);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  
  // Calculate coefficient of variation
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const cv = Math.sqrt(variance) / mean;
  
  // Convert CV to consistency score (lower CV = higher consistency)
  const consistencyScore = Math.max(0, Math.min(1, 1 - cv * 2));
  
  return {
    consistent: consistencyScore >= consistencyThreshold,
    consistencyScore
  };
}

/**
 * Apply damping to short-term fluctuations
 */
export function dampFluctuations(
  values: number[],
  dampingFactor: number
): number[] {
  if (values.length <= 1) return values;
  
  const dampedValues: number[] = [values[0]];
  
  for (let i = 1; i < values.length; i++) {
    const dampedValue = dampedValues[i - 1] * (1 - dampingFactor) + values[i] * dampingFactor;
    dampedValues.push(dampedValue);
  }
  
  return dampedValues;
}

/**
 * Determine stability state for a parameter
 */
export function determineStabilityState(
  parameter: OutputParameter,
  observations: Observation[]
): StabilityState {
  const policies = getGovernancePolicies();
  const biasCheck = canUpdateTwinParameter(parameter, policies.biasFlags);
  
  if (biasCheck.status === 'frozen') {
    return 'frozen';
  }
  
  if (biasCheck.status === 'monitoring') {
    return 'monitoring';
  }
  
  const requirements = getStabilityRequirements(parameter);
  const consistency = requireConsistentObservations(
    observations,
    requirements.minObservations,
    requirements.consistencyThreshold
  );
  
  if (!consistency.consistent) {
    return 'monitoring';
  }
  
  // Check for recent updates
  const recentObs = observations.slice(-5);
  const hasRecentChange = recentObs.some((obs, i) => {
    if (i === 0) return false;
    return Math.abs(obs.value - recentObs[i - 1].value) / recentObs[i - 1].value > 0.05;
  });
  
  if (hasRecentChange) {
    return 'updating';
  }
  
  return 'stable';
}

/**
 * Calculate Twin stability metrics for a parameter
 */
export function calculateTwinStabilityMetrics(
  parameter: OutputParameter,
  observations: Observation[]
): TwinStabilityMetrics {
  const requirements = getStabilityRequirements(parameter);
  const state = determineStabilityState(parameter, observations);
  const consistency = requireConsistentObservations(
    observations,
    requirements.minObservations,
    requirements.consistencyThreshold
  );
  const monotonicity = checkMonotonicity(parameter, observations.map(o => o.value));
  
  const values = observations.map(o => o.value);
  const dampedValues = dampFluctuations(values, requirements.dampingFactor);
  const rollingAvg = calculateDampedRollingAverage(
    values,
    requirements.windowSize,
    requirements.dampingFactor
  );
  
  // Determine trend
  let trend: 'improving' | 'stable' | 'declining' = 'stable';
  if (values.length >= 3) {
    const recentMean = values.slice(-3).reduce((a, b) => a + b, 0) / 3;
    const olderMean = values.slice(0, 3).reduce((a, b) => a + b, 0) / Math.min(3, values.length);
    const change = (recentMean - olderMean) / olderMean;
    
    if (change > 0.03) trend = 'improving';
    else if (change < -0.03) trend = 'declining';
  }
  
  return {
    parameter,
    state,
    consistencyScore: consistency.consistencyScore * 100,
    observationsCount: observations.length,
    lastUpdate: observations[observations.length - 1]?.timestamp || new Date().toISOString(),
    lastValue: dampedValues[dampedValues.length - 1] || 0,
    rollingAverage: rollingAvg,
    trend,
    monotonicity: {
      enforced: requirements.monotonicityEnforced,
      violations: monotonicity.violations
    },
    dampingApplied: true
  };
}

/**
 * Generate user-facing explainability for a parameter
 */
export function generateTwinExplainability(
  parameter: OutputParameter,
  currentValue: number,
  observations: Observation[],
  stability: TwinStabilityMetrics
): TwinExplainability {
  const requirements = getStabilityRequirements(parameter);
  const policies = getGovernancePolicies();
  
  // Determine confidence level in plain English
  let confidenceLevel: 'high' | 'medium' | 'low';
  let confidenceExplanation: string;
  
  if (stability.consistencyScore >= 85) {
    confidenceLevel = 'high';
    confidenceExplanation = 'Your readings have been very consistent, giving us high confidence in this value.';
  } else if (stability.consistencyScore >= 65) {
    confidenceLevel = 'medium';
    confidenceExplanation = 'Your readings have shown some variation. We\'re monitoring to ensure accuracy.';
  } else {
    confidenceLevel = 'low';
    confidenceExplanation = 'Your readings have been variable. We need more consistent data to be confident.';
  }
  
  // Generate time window explanation
  const timeWindow = `Based on your last ${observations.length} readings over ${requirements.windowSize} days`;
  
  // Population calibration explanation
  const populationCalibrationApplied = policies.globalSettings.populationScalingEnabled;
  const calibrationExplanation = populationCalibrationApplied ?
    'We\'ve adjusted this value based on validated patterns for your profile.' : undefined;
  
  // Update status and reason in plain English
  let updateStatus: 'updated' | 'delayed' | 'suppressed' | 'monitoring';
  let updateStatusReason: string;
  
  switch (stability.state) {
    case 'stable':
      updateStatus = 'updated';
      updateStatusReason = 'Your health profile is up to date with your latest readings.';
      break;
    case 'updating':
      updateStatus = 'updated';
      updateStatusReason = 'We\'ve recently updated this based on new readings.';
      break;
    case 'monitoring':
      updateStatus = 'monitoring';
      updateStatusReason = 'We\'re collecting more data to ensure this is accurate.';
      break;
    case 'frozen':
      updateStatus = 'suppressed';
      updateStatusReason = 'We\'re holding off on updates while we validate the data quality.';
      break;
  }
  
  return {
    parameter,
    currentValue,
    confidenceLevel,
    confidenceExplanation,
    timeWindow,
    populationCalibrationApplied,
    calibrationExplanation,
    updateStatus,
    updateStatusReason,
    lastUpdated: stability.lastUpdate,
    nextExpectedUpdate: stability.state === 'frozen' ? 'Pending validation' : 
      new Date(Date.now() + 24 * 3600000).toISOString().split('T')[0]
  };
}

/**
 * Get bias-aware behavior for a parameter
 */
export function getBiasAwareBehavior(parameter: OutputParameter): BiasAwareBehavior {
  const policies = getGovernancePolicies();
  const biasCheck = canUpdateTwinParameter(parameter, policies.biasFlags);
  const relevantFlags = policies.biasFlags.filter(f => f.parameter === parameter);
  
  return {
    parameter,
    isFrozen: biasCheck.status === 'frozen',
    freezeReason: biasCheck.status === 'frozen' ? biasCheck.reason : undefined,
    freezeStartedAt: relevantFlags[0]?.detectedAt,
    resumeConditions: biasCheck.status === 'frozen' ? [
      'Model validation passes for this subgroup',
      'Bias flag is resolved by governance team',
      'Manual override by clinical reviewer'
    ] : [],
    currentStatus: biasCheck.status,
    displayMessage: biasCheck.status === 'frozen' ?
      'This reading is temporarily paused while we verify accuracy for your profile.' :
      biasCheck.status === 'monitoring' ?
        'We\'re monitoring this reading more closely for enhanced accuracy.' :
        'This reading is being tracked normally.'
  };
}

/**
 * Aggregate Twin feedback metrics for governance
 */
export function aggregateTwinFeedbackMetrics(
  allTwinMetrics: TwinStabilityMetrics[][]
): TwinFeedbackMetrics {
  const totalTwins = allTwinMetrics.length;
  let stableCount = 0;
  let monitoringCount = 0;
  let alertCount = 0;
  
  const parameterSuppression: Record<string, { suppressed: number; total: number }> = {};
  
  allTwinMetrics.forEach(twinParams => {
    let hasAlert = false;
    let allStable = true;
    
    twinParams.forEach(metric => {
      if (metric.state === 'frozen') {
        hasAlert = true;
        allStable = false;
      } else if (metric.state !== 'stable') {
        allStable = false;
      }
      
      // Track suppression
      if (!parameterSuppression[metric.parameter]) {
        parameterSuppression[metric.parameter] = { suppressed: 0, total: 0 };
      }
      parameterSuppression[metric.parameter].total++;
      if (metric.state === 'frozen') {
        parameterSuppression[metric.parameter].suppressed++;
      }
    });
    
    if (hasAlert) alertCount++;
    else if (allStable) stableCount++;
    else monitoringCount++;
  });
  
  return {
    totalTwins,
    stablePercentage: (stableCount / totalTwins) * 100,
    monitoringPercentage: (monitoringCount / totalTwins) * 100,
    alertPercentage: (alertCount / totalTwins) * 100,
    parameterSuppressionFrequency: Object.entries(parameterSuppression).map(([param, data]) => ({
      parameter: param as OutputParameter,
      suppressionRate: (data.suppressed / data.total) * 100,
      trend: 'stable' as const
    })),
    confidenceDrift: [],
    retrainingRecommendations: alertCount > totalTwins * 0.1 ? [
      {
        parameter: 'spo2' as OutputParameter,
        reason: 'High suppression rate across population',
        urgency: 'high' as const
      }
    ] : [],
    aggregatedAt: new Date().toISOString()
  };
}
