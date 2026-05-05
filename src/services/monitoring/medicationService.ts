import { supabase } from '@/integrations/supabase/client';

export interface USPMedication {
  id: string;
  ndc_code?: string;
  generic_name: string;
  brand_name?: string;
  drug_class: string;
  therapeutic_category?: string;
  route: string;
  dosage_form: string;
  strength: string;
  strength_unit: string;
  typical_dose_adult?: string;
  typical_dose_pediatric?: string;
  max_daily_dose?: string;
  frequency_options?: string[];
  contraindications?: string[];
  interactions?: string[];
  pregnancy_category?: string;
  controlled_substance_schedule?: string;
  requires_double_sign: boolean;
  is_high_alert: boolean;
  storage_requirements?: string;
  is_active: boolean;
}

export interface MedicationOrder {
  id: string;
  patient_admission_id: string;
  medication_id: string;
  order_type: 'scheduled' | 'PRN' | 'one-time' | 'continuous';
  dose: string;
  dose_unit: string;
  route: string;
  frequency: string;
  duration_days?: number;
  start_time: string;
  end_time?: string;
  prn_reason?: string;
  max_prn_doses_per_day?: number;
  ordered_by: string;
  ordered_at: string;
  verified_by?: string;
  verified_at?: string;
  status: 'active' | 'held' | 'discontinued' | 'completed';
  discontinued_by?: string;
  discontinued_at?: string;
  discontinue_reason?: string;
  indication?: string;
  diagnosis_code?: string;
  special_instructions?: string;
  medication_info?: USPMedication;
}

export interface MedicationAdministration {
  id: string;
  order_id: string;
  patient_admission_id: string;
  medication_id: string;
  scheduled_time: string;
  administered_time?: string;
  administered_dose?: string;
  administered_route?: string;
  status: 'scheduled' | 'given' | 'held' | 'refused' | 'not_given';
  hold_reason?: string;
  refusal_reason?: string;
  not_given_reason?: string;
  administered_by?: string;
  witnessed_by?: string;
  patient_response?: string;
  adverse_reaction: boolean;
  reaction_details?: string;
  administration_site?: string;
  notes?: string;
  medication_info?: USPMedication;
  order_info?: MedicationOrder;
}

// Search medications
export async function searchMedications(
  query: string,
  filters?: {
    drug_class?: string;
    route?: string;
    therapeutic_category?: string;
  }
): Promise<USPMedication[]> {
  let dbQuery = supabase
    .from('monitoring_usp_medications')
    .select('*')
    .eq('is_active', true)
    .order('generic_name');

  if (query) {
    dbQuery = dbQuery.or(`generic_name.ilike.%${query}%,brand_name.ilike.%${query}%,ndc_code.ilike.%${query}%`);
  }

  if (filters?.drug_class) {
    dbQuery = dbQuery.eq('drug_class', filters.drug_class);
  }

  if (filters?.route) {
    dbQuery = dbQuery.eq('route', filters.route);
  }

  if (filters?.therapeutic_category) {
    dbQuery = dbQuery.eq('therapeutic_category', filters.therapeutic_category);
  }

  const { data, error } = await dbQuery.limit(50);

  if (error) {
    console.error('Error searching medications:', error);
    return [];
  }

  return (data || []) as USPMedication[];
}

// Get medication by ID
export async function getMedication(id: string): Promise<USPMedication | null> {
  const { data, error } = await supabase
    .from('monitoring_usp_medications')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching medication:', error);
    return null;
  }

  return data as USPMedication;
}

// Get drug classes for filter
export async function getDrugClasses(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_usp_medications')
    .select('drug_class')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching drug classes:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.drug_class))].sort();
  return unique;
}

// Get therapeutic categories for filter
export async function getTherapeuticCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_usp_medications')
    .select('therapeutic_category')
    .eq('is_active', true)
    .not('therapeutic_category', 'is', null);

  if (error) {
    console.error('Error fetching therapeutic categories:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.therapeutic_category).filter(Boolean))].sort();
  return unique as string[];
}

// Get routes for filter
export async function getMedicationRoutes(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_usp_medications')
    .select('route')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching routes:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.route))].sort();
  return unique;
}

// Create medication order
export async function createMedicationOrder(
  order: Omit<MedicationOrder, 'id' | 'ordered_at' | 'medication_info'>
): Promise<MedicationOrder | null> {
  const { data, error } = await supabase
    .from('monitoring_medication_orders')
    .insert([{
      ...order,
      ordered_at: new Date().toISOString(),
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating medication order:', error);
    throw error;
  }

  return data as MedicationOrder;
}

// Fetch medication orders for patient
export async function fetchMedicationOrders(
  admissionId: string,
  status?: string
): Promise<MedicationOrder[]> {
  let query = supabase
    .from('monitoring_medication_orders')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .order('ordered_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching medication orders:', error);
    return [];
  }

  // Fetch medication info for each order
  const ordersWithMedInfo = await Promise.all(
    (data || []).map(async (order) => {
      const { data: med } = await supabase
        .from('monitoring_usp_medications')
        .select('*')
        .eq('id', order.medication_id)
        .single();

      return {
        ...order,
        medication_info: med || undefined,
      } as MedicationOrder;
    })
  );

  return ordersWithMedInfo;
}

// Discontinue medication order
export async function discontinueMedicationOrder(
  orderId: string,
  discontinuedBy: string,
  reason: string
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_medication_orders')
    .update({
      status: 'discontinued',
      discontinued_by: discontinuedBy,
      discontinued_at: new Date().toISOString(),
      discontinue_reason: reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (error) {
    console.error('Error discontinuing order:', error);
    return false;
  }

  return true;
}

// Fetch MAR (Medication Administration Record) for patient
export async function fetchMedicationAdministrations(
  admissionId: string,
  dateRange?: { start: string; end: string }
): Promise<MedicationAdministration[]> {
  let query = supabase
    .from('monitoring_medication_administrations')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .order('scheduled_time', { ascending: true });

  if (dateRange) {
    query = query
      .gte('scheduled_time', dateRange.start)
      .lte('scheduled_time', dateRange.end);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching MAR:', error);
    return [];
  }

  // Fetch medication info
  const marWithInfo = await Promise.all(
    (data || []).map(async (admin) => {
      const { data: med } = await supabase
        .from('monitoring_usp_medications')
        .select('*')
        .eq('id', admin.medication_id)
        .single();

      return {
        ...admin,
        medication_info: med || undefined,
      } as MedicationAdministration;
    })
  );

  return marWithInfo;
}

// Record medication administration
export async function recordMedicationAdministration(
  administration: Omit<MedicationAdministration, 'id' | 'medication_info' | 'order_info'>
): Promise<MedicationAdministration | null> {
  const { data, error } = await supabase
    .from('monitoring_medication_administrations')
    .insert([administration])
    .select()
    .single();

  if (error) {
    console.error('Error recording administration:', error);
    throw error;
  }

  return data as MedicationAdministration;
}

// Update medication administration status
export async function updateMedicationAdministration(
  id: string,
  updates: Partial<MedicationAdministration>
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_medication_administrations')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('Error updating administration:', error);
    return false;
  }

  return true;
}

// Get scheduled medications due soon
export async function getUpcomingMedications(
  admissionId: string,
  withinMinutes: number = 60
): Promise<MedicationAdministration[]> {
  const now = new Date();
  const upcoming = new Date(now.getTime() + withinMinutes * 60000);

  const { data, error } = await supabase
    .from('monitoring_medication_administrations')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .eq('status', 'scheduled')
    .gte('scheduled_time', now.toISOString())
    .lte('scheduled_time', upcoming.toISOString())
    .order('scheduled_time', { ascending: true });

  if (error) {
    console.error('Error fetching upcoming medications:', error);
    return [];
  }

  // Fetch medication info
  const withInfo = await Promise.all(
    (data || []).map(async (admin) => {
      const { data: med } = await supabase
        .from('monitoring_usp_medications')
        .select('*')
        .eq('id', admin.medication_id)
        .single();

      return {
        ...admin,
        medication_info: med || undefined,
      } as MedicationAdministration;
    })
  );

  return withInfo;
}
