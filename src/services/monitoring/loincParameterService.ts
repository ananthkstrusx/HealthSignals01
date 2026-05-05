import { supabase } from '@/integrations/supabase/client';

export interface LOINCParameter {
  id: string;
  loinc_code: string;
  display_name: string;
  short_name?: string;
  unit: string;
  ucum_unit?: string;
  category?: string;
  specimen_type?: string;
  method_type?: string;
  min_normal?: number;
  max_normal?: number;
  critical_low?: number;
  critical_high?: number;
  panic_low?: number;
  panic_high?: number;
  monitoring_frequency_inpatient?: string;
  monitoring_frequency_outpatient?: string;
  decimal_precision: number;
  is_calculated: boolean;
  calculation_formula?: string;
  related_codes?: string[];
  is_active: boolean;
}

export type ThresholdStatus = 'normal' | 'low' | 'high' | 'critical_low' | 'critical_high' | 'panic_low' | 'panic_high';

export interface ThresholdResult {
  status: ThresholdStatus;
  isNormal: boolean;
  isCritical: boolean;
  isPanic: boolean;
  message: string;
}

// Fetch all LOINC parameters
export async function fetchLOINCParameters(): Promise<LOINCParameter[]> {
  const { data, error } = await supabase
    .from('monitoring_loinc_parameters')
    .select('*')
    .eq('is_active', true)
    .order('category', { ascending: true });

  if (error) {
    console.error('Error fetching LOINC parameters:', error);
    return [];
  }

  return (data || []) as LOINCParameter[];
}

// Get parameter by LOINC code
export async function getParameterByCode(loincCode: string): Promise<LOINCParameter | null> {
  const { data, error } = await supabase
    .from('monitoring_loinc_parameters')
    .select('*')
    .eq('loinc_code', loincCode)
    .single();

  if (error) {
    console.error('Error fetching LOINC parameter:', error);
    return null;
  }

  return data as LOINCParameter;
}

// Get parameters by category
export async function getParametersByCategory(category: string): Promise<LOINCParameter[]> {
  const { data, error } = await supabase
    .from('monitoring_loinc_parameters')
    .select('*')
    .eq('category', category)
    .eq('is_active', true)
    .order('display_name');

  if (error) {
    console.error('Error fetching parameters by category:', error);
    return [];
  }

  return (data || []) as LOINCParameter[];
}

// Get categories
export async function getLOINCCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_loinc_parameters')
    .select('category')
    .eq('is_active', true)
    .not('category', 'is', null);

  if (error) {
    console.error('Error fetching LOINC categories:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.category).filter(Boolean))].sort();
  return unique as string[];
}

// Check value against thresholds
export function checkThreshold(param: LOINCParameter, value: number): ThresholdResult {
  // Check panic levels first (most critical)
  if (param.panic_low !== null && param.panic_low !== undefined && value < param.panic_low) {
    return {
      status: 'panic_low',
      isNormal: false,
      isCritical: true,
      isPanic: true,
      message: `PANIC: ${value} ${param.unit} is critically low (< ${param.panic_low})`,
    };
  }

  if (param.panic_high !== null && param.panic_high !== undefined && value > param.panic_high) {
    return {
      status: 'panic_high',
      isNormal: false,
      isCritical: true,
      isPanic: true,
      message: `PANIC: ${value} ${param.unit} is critically high (> ${param.panic_high})`,
    };
  }

  // Check critical levels
  if (param.critical_low !== null && param.critical_low !== undefined && value < param.critical_low) {
    return {
      status: 'critical_low',
      isNormal: false,
      isCritical: true,
      isPanic: false,
      message: `Critical: ${value} ${param.unit} is very low (< ${param.critical_low})`,
    };
  }

  if (param.critical_high !== null && param.critical_high !== undefined && value > param.critical_high) {
    return {
      status: 'critical_high',
      isNormal: false,
      isCritical: true,
      isPanic: false,
      message: `Critical: ${value} ${param.unit} is very high (> ${param.critical_high})`,
    };
  }

  // Check normal range
  if (param.min_normal !== null && param.min_normal !== undefined && value < param.min_normal) {
    return {
      status: 'low',
      isNormal: false,
      isCritical: false,
      isPanic: false,
      message: `Low: ${value} ${param.unit} (normal: ${param.min_normal}-${param.max_normal})`,
    };
  }

  if (param.max_normal !== null && param.max_normal !== undefined && value > param.max_normal) {
    return {
      status: 'high',
      isNormal: false,
      isCritical: false,
      isPanic: false,
      message: `High: ${value} ${param.unit} (normal: ${param.min_normal}-${param.max_normal})`,
    };
  }

  return {
    status: 'normal',
    isNormal: true,
    isCritical: false,
    isPanic: false,
    message: `Normal: ${value} ${param.unit}`,
  };
}

// Get status color for threshold
export function getThresholdColor(status: ThresholdStatus): string {
  switch (status) {
    case 'panic_low':
    case 'panic_high':
      return 'text-red-600 bg-red-100 dark:bg-red-900/30';
    case 'critical_low':
    case 'critical_high':
      return 'text-orange-600 bg-orange-100 dark:bg-orange-900/30';
    case 'low':
    case 'high':
      return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
    case 'normal':
    default:
      return 'text-green-600 bg-green-100 dark:bg-green-900/30';
  }
}

// Get icon for threshold status
export function getThresholdIcon(status: ThresholdStatus): string {
  switch (status) {
    case 'panic_low':
    case 'critical_low':
    case 'low':
      return '↓';
    case 'panic_high':
    case 'critical_high':
    case 'high':
      return '↑';
    case 'normal':
    default:
      return '✓';
  }
}

// Format value with proper precision
export function formatValue(value: number, param: LOINCParameter): string {
  const precision = param.decimal_precision ?? 1;
  return value.toFixed(precision);
}

// Get monitoring frequency based on mode
export function getMonitoringFrequency(
  param: LOINCParameter,
  mode: 'inpatient' | 'outpatient'
): string {
  return mode === 'inpatient'
    ? param.monitoring_frequency_inpatient || 'daily'
    : param.monitoring_frequency_outpatient || 'per-visit';
}

// Get vital sign parameters
export async function getVitalSignParameters(): Promise<LOINCParameter[]> {
  return getParametersByCategory('vitals');
}

// Get lab parameters
export async function getLabParameters(): Promise<LOINCParameter[]> {
  const categories = ['metabolic', 'electrolytes', 'hematology', 'liver', 'lipids', 'cardiac', 'abg', 'thyroid', 'inflammatory'];
  const results = await Promise.all(categories.map(cat => getParametersByCategory(cat)));
  return results.flat();
}
