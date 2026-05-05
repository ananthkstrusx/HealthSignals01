/**
 * Hook to fetch renal baseline values from laboratory_results.
 * Pulls from laboratory_results joined with laboratory_tests for renal parameters.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type RenalParameter = 'CREATININE' | 'BUN';

export interface RenalBaseline {
  parameter: RenalParameter;
  value: number;
  unit: string;
  testDate: string;
  sourceTable: string;
  isValid: boolean;
}

export interface RenalBaselinesResult {
  baselines: Map<RenalParameter, RenalBaseline>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Mapping from laboratory_tests names to our parameter codes
const TEST_NAME_TO_PARAMETER: Record<string, RenalParameter> = {
  'Creatinine': 'CREATININE',
  'Blood Urea Nitrogen': 'BUN',
  'BUN': 'BUN',
  'Urea': 'BUN',
};

// Default units for each renal parameter
const DEFAULT_UNITS: Record<RenalParameter, string> = {
  'CREATININE': 'mg/dL',
  'BUN': 'mg/dL',
};

export function useRenalBaselines(userId: string | undefined): RenalBaselinesResult {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['renal-baselines', userId],
    queryFn: async (): Promise<Map<RenalParameter, RenalBaseline>> => {
      if (!userId) {
        return new Map();
      }

      const baselines = new Map<RenalParameter, RenalBaseline>();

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
        console.error('Error fetching renal lab results:', labError);
        throw labError;
      }

      if (labResults && labResults.length > 0) {
        // Group by parameter, take the most recent for each
        const seenParameters = new Set<RenalParameter>();
        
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
export function hasRenalCalibration(
  baselines: Map<RenalParameter, RenalBaseline>,
  parameter: RenalParameter
): boolean {
  const baseline = baselines.get(parameter);
  return !!baseline && baseline.isValid;
}

/**
 * Get confidence level based on baseline recency
 * Returns: 'low' | 'fair' | 'good' | 'high'
 */
export function getRenalConfidence(
  baseline: RenalBaseline | undefined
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
 * Calculate risk level based on renal value and reference ranges
 */
export function calculateRenalRisk(
  parameter: RenalParameter,
  value: number
): 'mild' | 'moderate' | 'high' {
  switch (parameter) {
    case 'CREATININE':
      // Normal: 0.5-1.2 mg/dL
      if (value >= 0.5 && value <= 1.2) return 'mild';
      if (value > 1.2 && value <= 1.5) return 'moderate';
      if (value < 0.5) return 'moderate';
      return 'high';
      
    case 'BUN':
      // Normal: 6-24 mg/dL
      if (value >= 6 && value <= 24) return 'mild';
      if ((value > 24 && value <= 30) || (value >= 3 && value < 6)) return 'moderate';
      return 'high';
      
    default:
      return 'moderate';
  }
}

/**
 * Get display label for parameter
 */
export function getRenalLabel(parameter: RenalParameter): string {
  const labels: Record<RenalParameter, string> = {
    'CREATININE': 'Creatinine',
    'BUN': 'Blood Urea Nitrogen',
  };
  return labels[parameter];
}
