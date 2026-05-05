/**
 * Hook to fetch vitals baseline values from vital_signs table.
 * Pulls calibrated Heart Rate, BP, SpO2, RR, Temperature from vital_signs.
 * HRV and RR are inferred values - marked as such.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type VitalsParameter = 'HEART_RATE' | 'HRV' | 'RR' | 'SYSTOLIC_BP' | 'DIASTOLIC_BP' | 'SPO2' | 'TEMPERATURE';

export interface VitalsBaseline {
  parameter: VitalsParameter;
  value: number;
  unit: string;
  testDate: string;
  sourceTable: string;
  isValid: boolean;
  isInferred: boolean; // For HRV and RR which don't have direct lab baselines
}

export interface VitalsBaselinesResult {
  baselines: Map<VitalsParameter, VitalsBaseline>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Default units for each vital parameter
const DEFAULT_UNITS: Record<VitalsParameter, string> = {
  'HEART_RATE': 'bpm',
  'HRV': 'ms',
  'RR': 'breaths/min',
  'SYSTOLIC_BP': 'mmHg',
  'DIASTOLIC_BP': 'mmHg',
  'SPO2': '%',
  'TEMPERATURE': '°F',
};

// Parameters that are inferred (no direct clinical baseline available)
const INFERRED_PARAMETERS: VitalsParameter[] = ['HRV', 'RR'];

export function useVitalsBaselines(userId: string | undefined): VitalsBaselinesResult {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['vitals-baselines', userId],
    queryFn: async (): Promise<Map<VitalsParameter, VitalsBaseline>> => {
      if (!userId) {
        return new Map();
      }

      const baselines = new Map<VitalsParameter, VitalsBaseline>();

      // Fetch from vital_signs table - get most recent entry
      const { data: vitalSigns, error: vitalsError } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(1);

      if (vitalsError) {
        console.error('Error fetching vital signs:', vitalsError);
        throw vitalsError;
      }

      if (vitalSigns && vitalSigns.length > 0) {
        const latest = vitalSigns[0];
        const testDate = latest.date || latest.created_at;

        // Heart Rate
        if (latest.heart_rate !== null && latest.heart_rate !== undefined) {
          baselines.set('HEART_RATE', {
            parameter: 'HEART_RATE',
            value: Number(latest.heart_rate),
            unit: DEFAULT_UNITS['HEART_RATE'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: false,
          });
        }

        // Systolic BP
        if (latest.blood_pressure_systolic !== null && latest.blood_pressure_systolic !== undefined) {
          baselines.set('SYSTOLIC_BP', {
            parameter: 'SYSTOLIC_BP',
            value: Number(latest.blood_pressure_systolic),
            unit: DEFAULT_UNITS['SYSTOLIC_BP'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: false,
          });
        }

        // Diastolic BP
        if (latest.blood_pressure_diastolic !== null && latest.blood_pressure_diastolic !== undefined) {
          baselines.set('DIASTOLIC_BP', {
            parameter: 'DIASTOLIC_BP',
            value: Number(latest.blood_pressure_diastolic),
            unit: DEFAULT_UNITS['DIASTOLIC_BP'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: false,
          });
        }

        // SpO2
        if (latest.oxygen_saturation !== null && latest.oxygen_saturation !== undefined) {
          baselines.set('SPO2', {
            parameter: 'SPO2',
            value: Number(latest.oxygen_saturation),
            unit: DEFAULT_UNITS['SPO2'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: false,
          });
        }

        // Respiratory Rate (if available)
        if (latest.respiratory_rate !== null && latest.respiratory_rate !== undefined) {
          baselines.set('RR', {
            parameter: 'RR',
            value: Number(latest.respiratory_rate),
            unit: DEFAULT_UNITS['RR'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: true, // RR is often derived/inferred
          });
        }

        // Temperature
        if (latest.temperature !== null && latest.temperature !== undefined) {
          baselines.set('TEMPERATURE', {
            parameter: 'TEMPERATURE',
            value: Number(latest.temperature),
            unit: DEFAULT_UNITS['TEMPERATURE'],
            testDate,
            sourceTable: 'vital_signs',
            isValid: true,
            isInferred: false,
          });
        }
      }

      return baselines;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  return {
    baselines: data || new Map(),
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Helper to check if a parameter has a valid calibration baseline
 */
export function hasVitalsCalibration(
  baselines: Map<VitalsParameter, VitalsBaseline>,
  parameter: VitalsParameter
): boolean {
  const baseline = baselines.get(parameter);
  return !!baseline && baseline.isValid;
}

/**
 * Get confidence level based on baseline recency
 * Returns: 'low' | 'fair' | 'good' | 'high'
 */
export function getVitalsConfidence(
  baseline: VitalsBaseline | undefined
): 'low' | 'fair' | 'good' | 'high' {
  if (!baseline) return 'low';
  
  // Inferred parameters get lower base confidence
  if (baseline.isInferred) {
    return 'fair';
  }

  const testDate = new Date(baseline.testDate);
  const now = new Date();
  const daysSinceTest = Math.floor((now.getTime() - testDate.getTime()) / (1000 * 60 * 60 * 24));

  // Very recent tests (< 1 day) = high confidence
  if (daysSinceTest < 1) return 'high';
  // Recent tests (1-7 days) = good confidence
  if (daysSinceTest < 7) return 'good';
  // Moderate age (7-30 days) = fair confidence
  if (daysSinceTest < 30) return 'fair';
  // Older tests = low confidence
  return 'low';
}

/**
 * Calculate risk level based on vital value and reference ranges
 */
export function calculateVitalsRisk(
  parameter: VitalsParameter,
  value: number
): 'mild' | 'moderate' | 'high' {
  switch (parameter) {
    case 'HEART_RATE':
      // Normal: 60-100 bpm
      if (value >= 60 && value <= 100) return 'mild';
      if ((value >= 50 && value < 60) || (value > 100 && value <= 110)) return 'moderate';
      return 'high';
      
    case 'HRV':
      // Normal: 20-70 ms (higher is generally better)
      if (value >= 30 && value <= 70) return 'mild';
      if ((value >= 15 && value < 30) || (value > 70 && value <= 100)) return 'moderate';
      return 'high';
      
    case 'RR':
      // Normal: 12-20 breaths/min
      if (value >= 12 && value <= 20) return 'mild';
      if ((value >= 8 && value < 12) || (value > 20 && value <= 25)) return 'moderate';
      return 'high';
      
    case 'SYSTOLIC_BP':
      // Normal: <120, Elevated: 120-129, High: 130+
      if (value < 120) return 'mild';
      if (value >= 120 && value < 140) return 'moderate';
      return 'high';
      
    case 'DIASTOLIC_BP':
      // Normal: <80, Elevated: 80-89, High: 90+
      if (value < 80) return 'mild';
      if (value >= 80 && value < 90) return 'moderate';
      return 'high';
      
    case 'SPO2':
      // Normal: 95-100%
      if (value >= 95) return 'mild';
      if (value >= 90 && value < 95) return 'moderate';
      return 'high';
      
    case 'TEMPERATURE':
      // Normal: 97.0-99.0°F
      if (value >= 97.0 && value <= 99.0) return 'mild';
      if ((value >= 95.0 && value < 97.0) || (value > 99.0 && value <= 100.4)) return 'moderate';
      return 'high';
      
    default:
      return 'moderate';
  }
}

/**
 * Get display label for parameter
 */
export function getVitalsLabel(parameter: VitalsParameter): string {
  const labels: Record<VitalsParameter, string> = {
    'HEART_RATE': 'Heart Rate',
    'HRV': 'HRV',
    'RR': 'Respiratory Rate',
    'SYSTOLIC_BP': 'Systolic BP',
    'DIASTOLIC_BP': 'Diastolic BP',
    'SPO2': 'SpO₂',
    'TEMPERATURE': 'Temperature',
  };
  return labels[parameter];
}

/**
 * Check if parameter is inferred (no direct baseline available)
 */
export function isInferredParameter(parameter: VitalsParameter): boolean {
  return INFERRED_PARAMETERS.includes(parameter);
}
