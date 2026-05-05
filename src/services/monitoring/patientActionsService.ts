import { supabase } from '@/integrations/supabase/client';

export type ActionType = 
  | 'medication_given'
  | 'vital_checked'
  | 'intervention'
  | 'observation'
  | 'procedure'
  | 'assessment'
  | 'communication'
  | 'escalation'
  | 'handoff'
  | 'alert_acknowledged';

export type ActionCategory = 'nursing' | 'medical' | 'pharmacy' | 'allied_health' | 'administrative';

export type ActionStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export interface PatientAction {
  id: string;
  patient_admission_id: string;
  action_type: ActionType;
  action_category: ActionCategory;
  title: string;
  description?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: ActionStatus;
  scheduled_time?: string;
  completed_time?: string;
  performed_by?: string;
  verified_by?: string;
  medication_id?: string;
  medication_dose?: string;
  medication_route?: string;
  related_reading_id?: string;
  related_alert_id?: string;
  related_task_id?: string;
  notes?: string;
  attachments?: any[];
  created_at: string;
  performer_profile?: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
  medication_info?: {
    generic_name: string;
    brand_name?: string;
    strength: string;
  };
}

// Log a new action
export async function logAction(
  action: Omit<PatientAction, 'id' | 'created_at' | 'performer_profile' | 'medication_info'>
): Promise<PatientAction | null> {
  const { data, error } = await supabase
    .from('monitoring_patient_actions')
    .insert([{
      ...action,
      completed_time: action.status === 'completed' ? new Date().toISOString() : action.completed_time,
    }])
    .select()
    .single();

  if (error) {
    console.error('Error logging action:', error);
    throw error;
  }

  return data as PatientAction;
}

// Fetch actions for a patient
export async function fetchPatientActions(
  admissionId: string,
  filters?: {
    action_type?: ActionType;
    action_category?: ActionCategory;
    status?: ActionStatus;
    date_from?: string;
    date_to?: string;
  }
): Promise<PatientAction[]> {
  let query = supabase
    .from('monitoring_patient_actions')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .order('created_at', { ascending: false });

  if (filters?.action_type) {
    query = query.eq('action_type', filters.action_type);
  }

  if (filters?.action_category) {
    query = query.eq('action_category', filters.action_category);
  }

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters?.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  const { data, error } = await query.limit(100);

  if (error) {
    console.error('Error fetching actions:', error);
    return [];
  }

  // Fetch performer profiles
  const actionsWithProfiles = await Promise.all(
    (data || []).map(async (action) => {
      let performer_profile;
      if (action.performed_by) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url')
          .eq('id', action.performed_by)
          .single();
        performer_profile = profile;
      }

      let medication_info;
      if (action.medication_id) {
        const { data: med } = await supabase
          .from('monitoring_usp_medications')
          .select('generic_name, brand_name, strength')
          .eq('id', action.medication_id)
          .single();
        medication_info = med;
      }

      return {
        ...action,
        performer_profile: performer_profile || undefined,
        medication_info: medication_info || undefined,
      } as PatientAction;
    })
  );

  return actionsWithProfiles;
}

// Update action status
export async function updateActionStatus(
  actionId: string,
  status: ActionStatus,
  notes?: string
): Promise<boolean> {
  const updates: any = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (status === 'completed') {
    updates.completed_time = new Date().toISOString();
  }

  if (notes) {
    updates.notes = notes;
  }

  const { error } = await supabase
    .from('monitoring_patient_actions')
    .update(updates)
    .eq('id', actionId);

  if (error) {
    console.error('Error updating action status:', error);
    return false;
  }

  return true;
}

// Get recent actions (last 24 hours)
export async function getRecentActions(admissionId: string): Promise<PatientAction[]> {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  return fetchPatientActions(admissionId, {
    date_from: yesterday.toISOString(),
  });
}

// Get action type icon
export function getActionTypeIcon(type: ActionType): string {
  switch (type) {
    case 'medication_given':
      return '💊';
    case 'vital_checked':
      return '📋';
    case 'intervention':
      return '🩹';
    case 'observation':
      return '👁️';
    case 'procedure':
      return '🔬';
    case 'assessment':
      return '📝';
    case 'communication':
      return '💬';
    case 'escalation':
      return '🚨';
    case 'handoff':
      return '🔄';
    case 'alert_acknowledged':
      return '⚠️';
    default:
      return '📌';
  }
}

// Get action type label
export function getActionTypeLabel(type: ActionType): string {
  switch (type) {
    case 'medication_given':
      return 'Medication Given';
    case 'vital_checked':
      return 'Vital Signs Check';
    case 'intervention':
      return 'Intervention';
    case 'observation':
      return 'Observation';
    case 'procedure':
      return 'Procedure';
    case 'assessment':
      return 'Assessment';
    case 'communication':
      return 'Communication';
    case 'escalation':
      return 'Escalation';
    case 'handoff':
      return 'Handoff';
    case 'alert_acknowledged':
      return 'Alert Acknowledged';
    default:
      return 'Action';
  }
}

// Get priority color
export function getActionPriorityColor(priority: string): string {
  switch (priority) {
    case 'urgent':
      return 'text-red-600 bg-red-100 dark:bg-red-900/30';
    case 'high':
      return 'text-orange-600 bg-orange-100 dark:bg-orange-900/30';
    case 'normal':
      return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30';
    case 'low':
      return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
    default:
      return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
  }
}

// Export action log for audit
export async function exportActionLog(
  admissionId: string,
  dateRange: { start: string; end: string }
): Promise<PatientAction[]> {
  return fetchPatientActions(admissionId, {
    date_from: dateRange.start,
    date_to: dateRange.end,
  });
}
