
export interface Appointment {
  id: string;
  patient_id: string;
  physician_id?: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow_up' | 'emergency' | 'routine_checkup';
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
  meeting_platform: 'teams' | 'google_meet' | 'in_person';
  meeting_url?: string;
  meeting_id?: string;
  auto_record: boolean;
  auto_transcribe: boolean;
  virtual_waiting_room: boolean;
  notes?: string;
  duration_minutes: number;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface AppointmentBookingData {
  patient_id: string;
  physician_id?: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: Appointment['appointment_type'];
  meeting_platform: Appointment['meeting_platform'];
  auto_record: boolean;
  auto_transcribe: boolean;
  virtual_waiting_room: boolean;
  duration_minutes: number;
  notes?: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
  physician_id?: string;
}

export interface VirtualWaitingRoom {
  appointment_id: string;
  patient_joined_at?: string;
  physician_joined_at?: string;
  status: 'waiting' | 'in_session' | 'ended';
  estimated_wait_time?: number;
}
