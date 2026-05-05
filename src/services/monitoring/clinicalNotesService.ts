import { supabase } from '@/integrations/supabase/client';

export type NoteType = 
  | 'progress_note'
  | 'nursing_note'
  | 'physician_order'
  | 'consult_note'
  | 'handoff_note'
  | 'family_communication'
  | 'procedure_note'
  | 'discharge_summary';

export interface ClinicalNote {
  id: string;
  patient_admission_id: string;
  note_type: NoteType;
  title?: string;
  content: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  author_id: string;
  author_role?: string;
  is_pinned: boolean;
  is_confidential: boolean;
  requires_cosign: boolean;
  cosigned_by?: string;
  cosigned_at?: string;
  related_action_id?: string;
  related_task_id?: string;
  related_diagnosis_code?: string;
  created_at: string;
  updated_at: string;
  author_profile?: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
  cosigner_profile?: {
    first_name: string;
    last_name: string;
  };
}

// Create a new note
export async function createNote(
  note: Omit<ClinicalNote, 'id' | 'created_at' | 'updated_at' | 'author_profile' | 'cosigner_profile'>
): Promise<ClinicalNote | null> {
  const { data, error } = await supabase
    .from('monitoring_clinical_notes')
    .insert([note])
    .select()
    .single();

  if (error) {
    console.error('Error creating note:', error);
    throw error;
  }

  return data as ClinicalNote;
}

// Fetch notes for a patient
export async function fetchPatientNotes(
  admissionId: string,
  filters?: {
    note_type?: NoteType;
    author_id?: string;
    is_pinned?: boolean;
    date_from?: string;
    date_to?: string;
  }
): Promise<ClinicalNote[]> {
  let query = supabase
    .from('monitoring_clinical_notes')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .order('created_at', { ascending: false });

  if (filters?.note_type) {
    query = query.eq('note_type', filters.note_type);
  }

  if (filters?.author_id) {
    query = query.eq('author_id', filters.author_id);
  }

  if (filters?.is_pinned !== undefined) {
    query = query.eq('is_pinned', filters.is_pinned);
  }

  if (filters?.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters?.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching notes:', error);
    return [];
  }

  // Fetch author profiles
  const notesWithProfiles = await Promise.all(
    (data || []).map(async (note) => {
      const { data: authorProfile } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url')
        .eq('id', note.author_id)
        .single();

      let cosigner_profile;
      if (note.cosigned_by) {
        const { data: cosignerData } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', note.cosigned_by)
          .single();
        cosigner_profile = cosignerData;
      }

      return {
        ...note,
        author_profile: authorProfile || undefined,
        cosigner_profile: cosigner_profile || undefined,
      } as ClinicalNote;
    })
  );

  return notesWithProfiles;
}

// Update a note
export async function updateNote(
  noteId: string,
  updates: Partial<Pick<ClinicalNote, 'title' | 'content' | 'priority' | 'is_pinned' | 'is_confidential'>>
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_clinical_notes')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', noteId);

  if (error) {
    console.error('Error updating note:', error);
    return false;
  }

  return true;
}

// Pin/Unpin a note
export async function togglePinNote(noteId: string, isPinned: boolean): Promise<boolean> {
  return updateNote(noteId, { is_pinned: isPinned });
}

// Cosign a note
export async function cosignNote(noteId: string, cosignerId: string): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_clinical_notes')
    .update({
      cosigned_by: cosignerId,
      cosigned_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', noteId);

  if (error) {
    console.error('Error cosigning note:', error);
    return false;
  }

  return true;
}

// Get pinned notes
export async function getPinnedNotes(admissionId: string): Promise<ClinicalNote[]> {
  return fetchPatientNotes(admissionId, { is_pinned: true });
}

// Search notes
export async function searchNotes(
  admissionId: string,
  searchQuery: string
): Promise<ClinicalNote[]> {
  const { data, error } = await supabase
    .from('monitoring_clinical_notes')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error searching notes:', error);
    return [];
  }

  // Fetch author profiles
  const notesWithProfiles = await Promise.all(
    (data || []).map(async (note) => {
      const { data: authorProfile } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url')
        .eq('id', note.author_id)
        .single();

      return {
        ...note,
        author_profile: authorProfile || undefined,
      } as ClinicalNote;
    })
  );

  return notesWithProfiles;
}

// Get note type icon
export function getNoteTypeIcon(type: NoteType): string {
  switch (type) {
    case 'progress_note':
      return '📝';
    case 'nursing_note':
      return '👩‍⚕️';
    case 'physician_order':
      return '📋';
    case 'consult_note':
      return '🩺';
    case 'handoff_note':
      return '🔄';
    case 'family_communication':
      return '👨‍👩‍👧';
    case 'procedure_note':
      return '🔬';
    case 'discharge_summary':
      return '🏠';
    default:
      return '📄';
  }
}

// Get note type label
export function getNoteTypeLabel(type: NoteType): string {
  switch (type) {
    case 'progress_note':
      return 'Progress Note';
    case 'nursing_note':
      return 'Nursing Note';
    case 'physician_order':
      return 'Physician Order';
    case 'consult_note':
      return 'Consult Note';
    case 'handoff_note':
      return 'Handoff Note';
    case 'family_communication':
      return 'Family Communication';
    case 'procedure_note':
      return 'Procedure Note';
    case 'discharge_summary':
      return 'Discharge Summary';
    default:
      return 'Note';
  }
}

// Get priority color
export function getNotePriorityColor(priority: string): string {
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

// Create handoff note with structured data
export async function createHandoffNote(
  admissionId: string,
  authorId: string,
  handoffData: {
    from_staff: string;
    to_staff: string;
    patient_summary: string;
    key_concerns: string[];
    shift_notes: string;
    pending_tasks: string[];
  }
): Promise<ClinicalNote | null> {
  const content = `
## Handoff Report

**From:** ${handoffData.from_staff}
**To:** ${handoffData.to_staff}

### Patient Summary
${handoffData.patient_summary}

### Key Concerns
${handoffData.key_concerns.map(c => `- ${c}`).join('\n')}

### Shift Notes
${handoffData.shift_notes}

### Pending Tasks
${handoffData.pending_tasks.map(t => `- [ ] ${t}`).join('\n')}
  `.trim();

  return createNote({
    patient_admission_id: admissionId,
    note_type: 'handoff_note',
    title: `Shift Handoff - ${new Date().toLocaleDateString()}`,
    content,
    priority: 'normal',
    author_id: authorId,
    is_pinned: false,
    is_confidential: false,
    requires_cosign: false,
  });
}
