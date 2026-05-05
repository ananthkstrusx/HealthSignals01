/**
 * Calibration Deviation Service for AcuVital One
 * 
 * Compares scan estimates against user-calibrated reference values
 * and flags significant deviations for lab verification
 */

import { supabase } from '@/integrations/supabase/client';

export interface CalibrationDeviation {
  metric: string;
  metricLabel: string;
  calibratedValue: number;
  estimatedValue: number;
  deviationPercent: number;
  requiresLabCheck: boolean;
  flagMessage: string;
  unit: string;
}

// Deviation thresholds per metric (percentage)
const DEVIATION_THRESHOLDS: Record<string, number> = {
  hemoglobin: 15,      // >15% deviation triggers lab check
  hba1c: 10,           // >10% deviation triggers lab check
  blood_glucose: 25,   // >25% deviation triggers lab check
  glucose: 25,
  total_cholesterol: 20,
  ldl_cholesterol: 20,
  hdl_cholesterol: 20,
  triglycerides: 25,
  hematocrit: 15,
};

const METRIC_LABELS: Record<string, string> = {
  hemoglobin: 'Hemoglobin',
  hba1c: 'HbA1c',
  blood_glucose: 'Blood Glucose',
  glucose: 'Blood Glucose',
  total_cholesterol: 'Total Cholesterol',
  ldl_cholesterol: 'LDL Cholesterol',
  hdl_cholesterol: 'HDL Cholesterol',
  triglycerides: 'Triglycerides',
  hematocrit: 'Hematocrit',
};

const METRIC_UNITS: Record<string, string> = {
  hemoglobin: 'g/dL',
  hba1c: '%',
  blood_glucose: 'mg/dL',
  glucose: 'mg/dL',
  total_cholesterol: 'mg/dL',
  ldl_cholesterol: 'mg/dL',
  hdl_cholesterol: 'mg/dL',
  triglycerides: 'mg/dL',
  hematocrit: '%',
};

/**
 * Fetch user's calibration values from acuvital_calibrations table
 */
export async function fetchUserCalibrations(
  userId: string
): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('acuvital_calibrations')
    .select('metric_type, reference_value')
    .eq('user_id', userId)
    .not('reference_value', 'is', null);

  if (error) {
    console.error('Error fetching calibrations:', error);
    return {};
  }

  const calibrations: Record<string, number> = {};
  data?.forEach((cal) => {
    if (cal.reference_value !== null) {
      calibrations[cal.metric_type] = cal.reference_value;
    }
  });

  return calibrations;
}

/**
 * Check calibration deviation for scan estimates
 * Returns list of deviations requiring lab check
 */
export async function checkCalibrationDeviation(
  userId: string,
  estimates: Record<string, number | null | undefined>
): Promise<CalibrationDeviation[]> {
  const calibrations = await fetchUserCalibrations(userId);
  const deviations: CalibrationDeviation[] = [];

  // Metrics to check for calibration deviation
  const metricsToCheck = [
    'hemoglobin',
    'hba1c',
    'blood_glucose',
    'glucose',
    'total_cholesterol',
    'ldl_cholesterol',
    'hdl_cholesterol',
    'triglycerides',
    'hematocrit',
  ];

  for (const metric of metricsToCheck) {
    const calibratedValue = calibrations[metric];
    const estimatedValue = estimates[metric];

    // Skip if no calibrated value or no estimated value
    if (
      calibratedValue === undefined ||
      estimatedValue === undefined ||
      estimatedValue === null ||
      isNaN(estimatedValue)
    ) {
      continue;
    }

    // Calculate deviation percentage
    const deviationPercent = Math.abs(
      ((estimatedValue - calibratedValue) / calibratedValue) * 100
    );

    const threshold = DEVIATION_THRESHOLDS[metric] || 20;
    const requiresLabCheck = deviationPercent > threshold;

    if (requiresLabCheck) {
      deviations.push({
        metric,
        metricLabel: METRIC_LABELS[metric] || metric,
        calibratedValue,
        estimatedValue,
        deviationPercent: Math.round(deviationPercent),
        requiresLabCheck,
        flagMessage: `Deviates ${Math.round(deviationPercent)}% from calibrated value (${calibratedValue.toFixed(1)}). Consider verifying with lab test.`,
        unit: METRIC_UNITS[metric] || '',
      });
    }
  }

  return deviations;
}

/**
 * Get deviation info for a specific metric
 */
export function getDeviationForMetric(
  deviations: CalibrationDeviation[],
  metricKey: string
): CalibrationDeviation | undefined {
  // Normalize metric key
  const normalizedKey = metricKey
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(':', '');

  return deviations.find(
    (d) =>
      d.metric === normalizedKey ||
      d.metric === metricKey ||
      d.metricLabel.toLowerCase().replace(/\s+/g, '_') === normalizedKey
  );
}
