
export interface Prescription {
  id: string;
  user_id: string;
  prescribed_by_id?: string;
  prescribed_by_name: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration?: string;
  instructions?: string;
  refills_remaining: number;
  total_refills: number;
  prescription_date: string;
  start_date?: string;
  end_date?: string;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  prescription_number?: string;
  pharmacy_name?: string;
  pharmacy_phone?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicationReminder {
  id: string;
  user_id: string;
  medication_id?: string;
  prescription_id?: string;
  reminder_time: string;
  days_of_week: number[];
  is_active: boolean;
  reminder_type: 'daily' | 'weekly' | 'monthly' | 'as_needed';
  dosage_amount?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicationAdherence {
  id: string;
  user_id: string;
  medication_id?: string;
  prescription_id?: string;
  reminder_id?: string;
  scheduled_time: string;
  taken_time?: string;
  status: 'pending' | 'taken' | 'missed' | 'skipped';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Treatment {
  id: string;
  user_id: string;
  prescribed_by_id?: string;
  prescribed_by_name?: string;
  treatment_name: string;
  treatment_type: 'physical_therapy' | 'surgery' | 'procedure' | 'therapy' | 'lifestyle' | 'other';
  description?: string;
  frequency?: string;
  duration?: string;
  start_date?: string;
  end_date?: string;
  status: 'active' | 'completed' | 'cancelled' | 'paused';
  location?: string;
  provider_name?: string;
  provider_contact?: string;
  instructions?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
