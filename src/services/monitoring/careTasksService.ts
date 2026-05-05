import { supabase } from '@/integrations/supabase/client';

export type TaskType = 
  | 'medication_due'
  | 'vital_check'
  | 'assessment'
  | 'lab_draw'
  | 'procedure'
  | 'discharge_planning'
  | 'consult_request'
  | 'follow_up'
  | 'dressing_change'
  | 'repositioning'
  | 'intake_output'
  | 'patient_education';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue' | 'cancelled';

export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface CareTask {
  id: string;
  patient_admission_id: string;
  task_type: TaskType;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  assigned_to?: string;
  assigned_role?: string;
  due_time: string;
  completed_time?: string;
  completed_by?: string;
  is_recurring: boolean;
  recurrence_rule?: string;
  parent_task_id?: string;
  medication_id?: string;
  medication_dose?: string;
  escalation_minutes?: number;
  escalated_at?: string;
  escalated_to?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  assignee_profile?: {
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

// Create a new task
export async function createTask(
  task: Omit<CareTask, 'id' | 'created_at' | 'assignee_profile' | 'medication_info'>
): Promise<CareTask | null> {
  const { data, error } = await supabase
    .from('monitoring_care_tasks')
    .insert([task])
    .select()
    .single();

  if (error) {
    console.error('Error creating task:', error);
    throw error;
  }

  return data as CareTask;
}

// Fetch tasks for a patient
export async function fetchPatientTasks(
  admissionId: string,
  filters?: {
    status?: TaskStatus | TaskStatus[];
    task_type?: TaskType;
    assigned_to?: string;
    due_from?: string;
    due_to?: string;
  }
): Promise<CareTask[]> {
  let query = supabase
    .from('monitoring_care_tasks')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .order('due_time', { ascending: true });

  if (filters?.status) {
    if (Array.isArray(filters.status)) {
      query = query.in('status', filters.status);
    } else {
      query = query.eq('status', filters.status);
    }
  }

  if (filters?.task_type) {
    query = query.eq('task_type', filters.task_type);
  }

  if (filters?.assigned_to) {
    query = query.eq('assigned_to', filters.assigned_to);
  }

  if (filters?.due_from) {
    query = query.gte('due_time', filters.due_from);
  }

  if (filters?.due_to) {
    query = query.lte('due_time', filters.due_to);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }

  // Fetch assignee profiles and medication info
  const tasksWithDetails = await Promise.all(
    (data || []).map(async (task) => {
      let assignee_profile;
      if (task.assigned_to) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url')
          .eq('id', task.assigned_to)
          .single();
        assignee_profile = profile;
      }

      let medication_info;
      if (task.medication_id) {
        const { data: med } = await supabase
          .from('monitoring_usp_medications')
          .select('generic_name, brand_name, strength')
          .eq('id', task.medication_id)
          .single();
        medication_info = med;
      }

      // Check if overdue
      const now = new Date();
      const dueTime = new Date(task.due_time);
      let status = task.status;
      if (status === 'pending' && dueTime < now) {
        status = 'overdue';
      }

      return {
        ...task,
        status,
        assignee_profile: assignee_profile || undefined,
        medication_info: medication_info || undefined,
      } as CareTask;
    })
  );

  return tasksWithDetails;
}

// Get pending tasks
export async function getPendingTasks(admissionId: string): Promise<CareTask[]> {
  return fetchPatientTasks(admissionId, {
    status: ['pending', 'overdue'],
  });
}

// Get overdue tasks
export async function getOverdueTasks(admissionId: string): Promise<CareTask[]> {
  const now = new Date().toISOString();
  const tasks = await fetchPatientTasks(admissionId, {
    status: 'pending',
    due_to: now,
  });
  return tasks.map(t => ({ ...t, status: 'overdue' as TaskStatus }));
}

// Complete a task
export async function completeTask(
  taskId: string,
  completedBy: string,
  notes?: string
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_care_tasks')
    .update({
      status: 'completed',
      completed_time: new Date().toISOString(),
      completed_by: completedBy,
      notes: notes,
    })
    .eq('id', taskId);

  if (error) {
    console.error('Error completing task:', error);
    return false;
  }

  return true;
}

// Assign task to user
export async function assignTask(
  taskId: string,
  userId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_care_tasks')
    .update({
      assigned_to: userId,
    })
    .eq('id', taskId);

  if (error) {
    console.error('Error assigning task:', error);
    return false;
  }

  return true;
}

// Escalate task
export async function escalateTask(
  taskId: string,
  escalateTo: string
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_care_tasks')
    .update({
      escalated_at: new Date().toISOString(),
      escalated_to: escalateTo,
      priority: 'urgent',
    })
    .eq('id', taskId);

  if (error) {
    console.error('Error escalating task:', error);
    return false;
  }

  return true;
}

// Cancel task
export async function cancelTask(taskId: string, reason?: string): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_care_tasks')
    .update({
      status: 'cancelled',
      notes: reason,
    })
    .eq('id', taskId);

  if (error) {
    console.error('Error cancelling task:', error);
    return false;
  }

  return true;
}

// Create recurring tasks from template
export async function createRecurringTasks(
  admissionId: string,
  template: {
    task_type: TaskType;
    title: string;
    description?: string;
    priority: TaskPriority;
    assigned_role?: string;
    medication_id?: string;
    medication_dose?: string;
  },
  schedule: {
    start_time: string;
    frequency_hours: number;
    duration_hours: number;
  }
): Promise<CareTask[]> {
  const tasks: Omit<CareTask, 'id' | 'created_at' | 'assignee_profile' | 'medication_info'>[] = [];
  
  const startTime = new Date(schedule.start_time);
  const endTime = new Date(startTime.getTime() + schedule.duration_hours * 60 * 60 * 1000);
  let currentTime = new Date(startTime);

  while (currentTime <= endTime) {
    tasks.push({
      patient_admission_id: admissionId,
      ...template,
      status: 'pending',
      is_recurring: true,
      recurrence_rule: `every_${schedule.frequency_hours}_hours`,
      due_time: currentTime.toISOString(),
    });
    currentTime = new Date(currentTime.getTime() + schedule.frequency_hours * 60 * 60 * 1000);
  }

  const { data, error } = await supabase
    .from('monitoring_care_tasks')
    .insert(tasks)
    .select();

  if (error) {
    console.error('Error creating recurring tasks:', error);
    throw error;
  }

  return (data || []) as CareTask[];
}

// Get task type icon
export function getTaskTypeIcon(type: TaskType): string {
  switch (type) {
    case 'medication_due':
      return '💊';
    case 'vital_check':
      return '📋';
    case 'assessment':
      return '📝';
    case 'lab_draw':
      return '🩸';
    case 'procedure':
      return '🔬';
    case 'discharge_planning':
      return '🏠';
    case 'consult_request':
      return '👨‍⚕️';
    case 'follow_up':
      return '📞';
    case 'dressing_change':
      return '🩹';
    case 'repositioning':
      return '🔄';
    case 'intake_output':
      return '📊';
    case 'patient_education':
      return '📚';
    default:
      return '📌';
  }
}

// Get task type label
export function getTaskTypeLabel(type: TaskType): string {
  switch (type) {
    case 'medication_due':
      return 'Medication Due';
    case 'vital_check':
      return 'Vital Signs Check';
    case 'assessment':
      return 'Assessment';
    case 'lab_draw':
      return 'Lab Draw';
    case 'procedure':
      return 'Procedure';
    case 'discharge_planning':
      return 'Discharge Planning';
    case 'consult_request':
      return 'Consult Request';
    case 'follow_up':
      return 'Follow Up';
    case 'dressing_change':
      return 'Dressing Change';
    case 'repositioning':
      return 'Repositioning';
    case 'intake_output':
      return 'I/O Recording';
    case 'patient_education':
      return 'Patient Education';
    default:
      return 'Task';
  }
}

// Get status color
export function getTaskStatusColor(status: TaskStatus): string {
  switch (status) {
    case 'overdue':
      return 'text-red-600 bg-red-100 dark:bg-red-900/30';
    case 'pending':
      return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
    case 'in_progress':
      return 'text-blue-600 bg-blue-100 dark:bg-blue-900/30';
    case 'completed':
      return 'text-green-600 bg-green-100 dark:bg-green-900/30';
    case 'cancelled':
      return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
    default:
      return 'text-gray-600 bg-gray-100 dark:bg-gray-800';
  }
}

// Get priority color
export function getTaskPriorityColor(priority: TaskPriority): string {
  switch (priority) {
    case 'urgent':
      return 'border-l-4 border-red-500';
    case 'high':
      return 'border-l-4 border-orange-500';
    case 'normal':
      return 'border-l-4 border-blue-500';
    case 'low':
      return 'border-l-4 border-gray-400';
    default:
      return '';
  }
}
