/**
 * Hook to fetch electrolyte baseline values from laboratory_results.
 * Pulls from laboratory_results joined with laboratory_tests for electrolyte parameters.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type ElectrolyteParameter = 'NA' | 'K' | 'CA' | 'MG' | 'CL';

export interface ElectrolyteBaseline {
  parameter: ElectrolyteParameter;
  value: number;
  unit: string;
  testDate: string;
  sourceTable: string;
  isValid: boolean;
}

export interface ElectrolyteBaselinesResult {
  baselines: Map<ElectrolyteParameter, ElectrolyteBaseline>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Mapping from laboratory_tests names to our parameter codes
const TEST_NAME_TO_PARAMETER: Record<string, ElectrolyteParameter> = {
  'Sodium': 'NA',
  'Potassium': 'K',
  'Calcium': 'CA',
  'Magnesium': 'MG',
  'Chloride': 'CL',
  'Chlorides': 'CL',
};

// Default units for each electrolyte
const DEFAULT_UNITS: Record<ElectrolyteParameter, string> = {
  'NA': 'mEq/L',
  'K': 'mEq/L',
  'CA': 'mg/dL',
  'MG': 'mg/dL',
  'CL': 'mEq/L',
};

export function useElectrolyteBaselines(userId: string | undefined): ElectrolyteBaselinesResult {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['electrolyte-baselines', userId],
    queryFn: async (): Promise<Map<ElectrolyteParameter, ElectrolyteBaseline>> => {
      if (!userId) {
        return new Map();
      }

      const baselines = new Map<ElectrolyteParameter, ElectrolyteBaseline>();

      // Fetch from laboratory_results joined with laboratory_tests
      const { data: labResults, error: labError } = await supabase
        .from('laboratory_results')
        .select(`
          id,
          numeric_value,
          unit,
          test_date,
          laboratory_tests!inner (
            name
          )
        `)
        .eq('user_id', userId)
        .not('numeric_value', 'is', null)
        .order('test_date', { ascending: false });

      if (labError) {
        console.error('Error fetching electrolyte lab results:', labError);
        throw labError;
      }

      if (labResults && labResults.length > 0) {
        // Group by parameter, take the most recent for each
        const seenParameters = new Set<ElectrolyteParameter>();
        
        for (const row of labResults) {
          const testName = (row.laboratory_tests as any)?.name;
          if (!testName) continue;
          
          const parameter = TEST_NAME_TO_PARAMETER[testName];
          if (!parameter || seenParameters.has(parameter)) continue;
          
          seenParameters.add(parameter);
          baselines.set(parameter, {
            parameter,
            value: Number(row.numeric_value),
            unit: row.unit || DEFAULT_UNITS[parameter],
            testDate: row.test_date,
            sourceTable: 'laboratory_results',
            isValid: true,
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
export function hasElectrolyteCalibration(
  baselines: Map<ElectrolyteParameter, ElectrolyteBaseline>,
  parameter: ElectrolyteParameter
): boolean {
  const baseline = baselines.get(parameter);
  return !!baseline && baseline.isValid;
}

/**
 * Get confidence level based on baseline recency
 * Returns: 'low' | 'fair' | 'good' | 'high'
 */
export function getElectrolyteConfidence(
  baseline: ElectrolyteBaseline | undefined
): 'low' | 'fair' | 'good' | 'high' {
  if (!baseline) return 'low';

  const testDate = new Date(baseline.testDate);
  const now = new Date();
  const daysSinceTest = Math.floor((now.getTime() - testDate.getTime()) / (1000 * 60 * 60 * 24));

  // Very recent tests (< 7 days) = high confidence
  if (daysSinceTest < 7) return 'high';
  // Recent tests (7-30 days) = good confidence
  if (daysSinceTest < 30) return 'good';
  // Moderate age (30-90 days) = fair confidence
  if (daysSinceTest < 90) return 'fair';
  // Older tests = low confidence
  return 'low';
}

/**
 * Calculate risk level based on electrolyte value and reference ranges
 */
export function calculateElectrolyteRisk(
  parameter: ElectrolyteParameter,
  value: number
): 'mild' | 'moderate' | 'high' {
  const ranges: Record<ElectrolyteParameter, { low: number; high: number; critLow: number; critHigh: number }> = {
    'NA': { critLow: 125, low: 136, high: 145, critHigh: 155 },
    'K': { critLow: 2.5, low: 3.5, high: 5.0, critHigh: 6.5 },
    'CA': { critLow: 6.0, low: 8.5, high: 10.5, critHigh: 13.0 },
    'MG': { critLow: 1.0, low: 1.7, high: 2.4, critHigh: 3.0 },
    'CL': { critLow: 85, low: 96, high: 106, critHigh: 115 },
  };

  const range = ranges[parameter];
  if (!range) return 'moderate';

  // Critical values = high risk
  if (value <= range.critLow || value >= range.critHigh) return 'high';
  
  // Outside normal but not critical = moderate risk
  if (value < range.low || value > range.high) return 'moderate';
  
  // Within normal range = mild (normal)
  return 'mild';
}

/**
 * Get display label for parameter
 */
export function getElectrolyteLabel(parameter: ElectrolyteParameter): string {
  const labels: Record<ElectrolyteParameter, string> = {
    'NA': 'Sodium',
    'K': 'Potassium',
    'CA': 'Calcium',
    'MG': 'Magnesium',
    'CL': 'Chloride',
  };
  return labels[parameter];
}
