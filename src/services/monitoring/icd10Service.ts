import { supabase } from '@/integrations/supabase/client';

export interface ICD10Code {
  id: string;
  code: string;
  description: string;
  category: string;
  subcategory?: string;
  is_billable: boolean;
  includes_notes?: string;
  excludes1_notes?: string;
  excludes2_notes?: string;
  code_first_notes?: string;
  use_additional_notes?: string;
  severity_level?: string;
  body_system?: string;
  is_chronic: boolean;
  is_acute: boolean;
  typical_los_days?: number;
  is_active: boolean;
}

// Search ICD-10 codes
export async function searchICD10Codes(
  query: string,
  filters?: {
    category?: string;
    body_system?: string;
    is_chronic?: boolean;
    is_acute?: boolean;
  }
): Promise<ICD10Code[]> {
  let dbQuery = supabase
    .from('monitoring_icd10_codes')
    .select('*')
    .eq('is_active', true)
    .order('code');

  if (query) {
    dbQuery = dbQuery.or(`code.ilike.%${query}%,description.ilike.%${query}%`);
  }

  if (filters?.category) {
    dbQuery = dbQuery.eq('category', filters.category);
  }

  if (filters?.body_system) {
    dbQuery = dbQuery.eq('body_system', filters.body_system);
  }

  if (filters?.is_chronic !== undefined) {
    dbQuery = dbQuery.eq('is_chronic', filters.is_chronic);
  }

  if (filters?.is_acute !== undefined) {
    dbQuery = dbQuery.eq('is_acute', filters.is_acute);
  }

  const { data, error } = await dbQuery.limit(100);

  if (error) {
    console.error('Error searching ICD-10 codes:', error);
    return [];
  }

  return (data || []) as ICD10Code[];
}

// Get ICD-10 code by code string
export async function getICD10Code(code: string): Promise<ICD10Code | null> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('*')
    .eq('code', code)
    .single();

  if (error) {
    console.error('Error fetching ICD-10 code:', error);
    return null;
  }

  return data as ICD10Code;
}

// Get categories for filter
export async function getICD10Categories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('category')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching ICD-10 categories:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.category))].sort();
  return unique;
}

// Get body systems for filter
export async function getICD10BodySystems(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('body_system')
    .eq('is_active', true)
    .not('body_system', 'is', null);

  if (error) {
    console.error('Error fetching body systems:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.body_system).filter(Boolean))].sort();
  return unique as string[];
}

// Get common diagnoses by body system
export async function getCommonDiagnosesBySystem(bodySystem: string): Promise<ICD10Code[]> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('*')
    .eq('body_system', bodySystem)
    .eq('is_active', true)
    .eq('is_billable', true)
    .order('code')
    .limit(50);

  if (error) {
    console.error('Error fetching common diagnoses:', error);
    return [];
  }

  return (data || []) as ICD10Code[];
}

// Get acute diagnoses (for emergency/urgent situations)
export async function getAcuteDiagnoses(): Promise<ICD10Code[]> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('*')
    .eq('is_acute', true)
    .eq('is_active', true)
    .order('code')
    .limit(100);

  if (error) {
    console.error('Error fetching acute diagnoses:', error);
    return [];
  }

  return (data || []) as ICD10Code[];
}

// Get chronic diagnoses (for ongoing conditions)
export async function getChronicDiagnoses(): Promise<ICD10Code[]> {
  const { data, error } = await supabase
    .from('monitoring_icd10_codes')
    .select('*')
    .eq('is_chronic', true)
    .eq('is_active', true)
    .order('code')
    .limit(100);

  if (error) {
    console.error('Error fetching chronic diagnoses:', error);
    return [];
  }

  return (data || []) as ICD10Code[];
}

// Format ICD-10 code for display
export function formatICD10Display(code: ICD10Code): string {
  return `${code.code} - ${code.description}`;
}

// Get severity badge color
export function getSeverityColor(severity?: string): string {
  switch (severity) {
    case 'severe':
      return 'destructive';
    case 'moderate':
      return 'warning';
    case 'mild':
      return 'secondary';
    default:
      return 'outline';
  }
}
