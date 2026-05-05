/**
 * Deviation Detector
 * Detects significant deviations from calibration baselines
 */

import { loadUnifiedCalibration } from './unifiedCalibrationLoader';
import { CalibrationAnchor } from './types';

export interface DeviationResult {
  metricType: string;
  parameter: string;
  currentValue: number;
  baselineValue: number;
  deviationPercent: number;
  deviationDirection: 'above' | 'below' | 'within';
  severity: 'normal' | 'mild' | 'moderate' | 'severe';
  requiresAttention: boolean;
  alertType?: 'normal' | 'health_anomaly' | 'physician_consult';
  requiresPhysicianConsult?: boolean;
}

export interface DeviationThresholds {
  mild: number;
  moderate: number;
  severe: number;
}

const DEFAULT_THRESHOLDS: Record<string, DeviationThresholds> = {
  heart_rate: { mild: 0.1, moderate: 0.2, severe: 0.3 },
  blood_pressure_systolic: { mild: 0.08, moderate: 0.15, severe: 0.25 },
  blood_pressure_diastolic: { mild: 0.1, moderate: 0.18, severe: 0.28 },
  respiration_rate: { mild: 0.15, moderate: 0.25, severe: 0.35 },
  spo2: { mild: 0.02, moderate: 0.04, severe: 0.06 },
  hemoglobin: { mild: 0.1, moderate: 0.2, severe: 0.3 },
  blood_glucose: { mild: 0.15, moderate: 0.3, severe: 0.5 },
  default: { mild: 0.12, moderate: 0.25, severe: 0.4 },
};

export async function detectDeviation(
  userId: string,
  metricType: string,
  currentValue: number
): Promise<DeviationResult | null> {
  const calibration = await loadUnifiedCalibration(userId);
  const anchor = calibration.anchors.find(a => a.metricType === metricType);

  if (!anchor) {
    return null;
  }

  const thresholds = DEFAULT_THRESHOLDS[metricType] || DEFAULT_THRESHOLDS.default;
  const deviationPercent = Math.abs(currentValue - anchor.anchorValue) / anchor.anchorValue;
  
  let deviationDirection: 'above' | 'below' | 'within' = 'within';
  if (currentValue > anchor.anchorValue * (1 + thresholds.mild)) {
    deviationDirection = 'above';
  } else if (currentValue < anchor.anchorValue * (1 - thresholds.mild)) {
    deviationDirection = 'below';
  }

  let severity: 'normal' | 'mild' | 'moderate' | 'severe' = 'normal';
  if (deviationPercent >= thresholds.severe) {
    severity = 'severe';
  } else if (deviationPercent >= thresholds.moderate) {
    severity = 'moderate';
  } else if (deviationPercent >= thresholds.mild) {
    severity = 'mild';
  }

  const alertType = severity === 'severe' ? 'physician_consult' 
    : severity === 'moderate' ? 'health_anomaly' 
    : 'normal';

  return {
    metricType,
    parameter: metricType,
    currentValue,
    baselineValue: anchor.anchorValue,
    deviationPercent,
    deviationDirection,
    severity,
    requiresAttention: severity === 'moderate' || severity === 'severe',
    alertType,
    requiresPhysicianConsult: severity === 'severe',
  };
}

// Overloaded function for compatibility - takes measurements object and calibration
export function detectAllDeviations(
  measurements: Record<string, { value: number; confidence: number; snr: number }>,
  calibration: { anchors: Array<{ metricType: string; anchorValue: number }> }
): DeviationResult[];

// Original async version for userId
export function detectAllDeviations(
  userId: string,
  currentValues: Record<string, number>
): Promise<DeviationResult[]>;

// Implementation
export function detectAllDeviations(
  arg1: string | Record<string, { value: number; confidence: number; snr: number }>,
  arg2: Record<string, number> | { anchors: Array<{ metricType: string; anchorValue: number }> }
): DeviationResult[] | Promise<DeviationResult[]> {
  // If first arg is an object (measurements), handle synchronously
  if (typeof arg1 === 'object') {
    const measurements = arg1;
    const calibration = arg2 as { anchors: Array<{ metricType: string; anchorValue: number }> };
    const results: DeviationResult[] = [];

    for (const [metricType, measurement] of Object.entries(measurements)) {
      const anchor = calibration.anchors.find(a => a.metricType === metricType);
      if (!anchor) continue;

      const currentValue = measurement.value;
      const thresholds = DEFAULT_THRESHOLDS[metricType] || DEFAULT_THRESHOLDS.default;
      const deviationPercent = Math.abs(currentValue - anchor.anchorValue) / anchor.anchorValue;

      let deviationDirection: 'above' | 'below' | 'within' = 'within';
      if (currentValue > anchor.anchorValue * (1 + thresholds.mild)) {
        deviationDirection = 'above';
      } else if (currentValue < anchor.anchorValue * (1 - thresholds.mild)) {
        deviationDirection = 'below';
      }

      let severity: 'normal' | 'mild' | 'moderate' | 'severe' = 'normal';
      if (deviationPercent >= thresholds.severe) {
        severity = 'severe';
      } else if (deviationPercent >= thresholds.moderate) {
        severity = 'moderate';
      } else if (deviationPercent >= thresholds.mild) {
        severity = 'mild';
      }

      const alertType = severity === 'severe' ? 'physician_consult' 
        : severity === 'moderate' ? 'health_anomaly' 
        : 'normal';

      results.push({
        metricType,
        parameter: metricType,
        currentValue,
        baselineValue: anchor.anchorValue,
        deviationPercent,
        deviationDirection,
        severity,
        requiresAttention: severity === 'moderate' || severity === 'severe',
        alertType,
        requiresPhysicianConsult: severity === 'severe',
      });
    }

    return results;
  }

  // Otherwise handle as userId (async)
  const userId = arg1 as string;
  const currentValues = arg2 as Record<string, number>;
  
  return (async () => {
    const results: DeviationResult[] = [];

    for (const [metricType, value] of Object.entries(currentValues)) {
      const deviation = await detectDeviation(userId, metricType, value);
      if (deviation) {
        results.push(deviation);
      }
    }

    return results;
  })();
}

export function getDeviationSeverityColor(severity: DeviationResult['severity']): string {
  switch (severity) {
    case 'severe': return 'text-red-600';
    case 'moderate': return 'text-orange-500';
    case 'mild': return 'text-yellow-500';
    default: return 'text-green-500';
  }
}
