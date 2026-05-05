import { supabase } from '@/integrations/supabase/client';

export type AdmissionType = 'inpatient' | 'outpatient';
export type AcuityLevel = 'critical' | 'serious' | 'fair' | 'good' | 'stable';
export type CodeStatus = 'full' | 'DNR' | 'DNI' | 'comfort';

export interface PatientAdmission {
  id: string;
  patient_id: string;
  organization_id?: string;
  admission_type: AdmissionType;
  // Inpatient
  bed_number?: string;
  room_number?: string;
  ward?: string;
  unit_type?: string;
  // Outpatient
  clinic_name?: string;
  exam_room?: string;
  appointment_time?: string;
  visit_reason?: string;
  visit_type?: string;
  // Clinical
  admission_date: string;
  admitting_diagnosis_code?: string;
  admitting_diagnosis_text?: string;
  secondary_diagnoses?: string[];
  chief_complaint?: string;
  allergies?: string[];
  acuity_level?: AcuityLevel;
  code_status?: CodeStatus;
  isolation_type?: string;
  fall_risk_level?: string;
  expected_discharge?: string;
  actual_discharge?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  // Joined data
  patient_profile?: {
    first_name: string;
    last_name: string;
    date_of_birth?: string;
    gender?: string;
    avatar_url?: string;
  };
  diagnosis_info?: {
    code: string;
    description: string;
    severity_level?: string;
  };
}

export interface DutyAssignment {
  id: string;
  patient_admission_id?: string;
  ward?: string;
  clinic_name?: string;
  staff_id: string;
  role_type: string;
  assignment_type: 'shift' | 'appointment';
  shift_start: string;
  shift_end: string;
  is_primary: boolean;
  notes?: string;
  staff_profile?: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
}

export interface PatientDevice {
  id: string;
  patient_admission_id: string;
  device_id: string;
  assignment_type: 'dedicated' | 'shared';
  assigned_at: string;
  is_active: boolean;
  device_info?: {
    manufacturer: string;
    model: string;
    device_type: string;
    serial_number?: string;
    status?: string;
  };
}

// Fetch patient admissions with filters
export async function fetchPatientAdmissions(
  mode?: AdmissionType,
  activeOnly: boolean = true
): Promise<PatientAdmission[]> {
  let query = supabase
    .from('monitoring_patient_admissions')
    .select('*')
    .order('admission_date', { ascending: false });

  if (mode) {
    query = query.eq('admission_type', mode);
  }

  if (activeOnly) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching patient admissions:', error);
    throw error;
  }

  // Fetch patient profiles for each admission
  const admissionsWithProfiles = await Promise.all(
    (data || []).map(async (admission) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, date_of_birth, gender, avatar_url')
        .eq('id', admission.patient_id)
        .single();

      let diagnosisInfo;
      if (admission.admitting_diagnosis_code) {
        const { data: diagnosis } = await supabase
          .from('monitoring_icd10_codes')
          .select('code, description, severity_level')
          .eq('code', admission.admitting_diagnosis_code)
          .single();
        diagnosisInfo = diagnosis;
      }

      return {
        ...admission,
        patient_profile: profile || undefined,
        diagnosis_info: diagnosisInfo || undefined,
      } as PatientAdmission;
    })
  );

  return admissionsWithProfiles;
}

// Fetch single admission with full details
export async function fetchPatientAdmission(admissionId: string): Promise<PatientAdmission | null> {
  const { data, error } = await supabase
    .from('monitoring_patient_admissions')
    .select('*')
    .eq('id', admissionId)
    .single();

  if (error) {
    console.error('Error fetching admission:', error);
    return null;
  }

  // Fetch patient profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('first_name, last_name, date_of_birth, gender, avatar_url')
    .eq('id', data.patient_id)
    .single();

  // Fetch diagnosis info
  let diagnosisInfo;
  if (data.admitting_diagnosis_code) {
    const { data: diagnosis } = await supabase
      .from('monitoring_icd10_codes')
      .select('code, description, severity_level')
      .eq('code', data.admitting_diagnosis_code)
      .single();
    diagnosisInfo = diagnosis;
  }

  return {
    ...data,
    patient_profile: profile || undefined,
    diagnosis_info: diagnosisInfo || undefined,
  } as PatientAdmission;
}

// Create new admission
export async function createPatientAdmission(
  admission: Omit<PatientAdmission, 'id' | 'created_at' | 'is_active'>
): Promise<PatientAdmission | null> {
  const { data, error } = await supabase
    .from('monitoring_patient_admissions')
    .insert([{ ...admission, is_active: true }])
    .select()
    .single();

  if (error) {
    console.error('Error creating admission:', error);
    throw error;
  }

  return data as PatientAdmission;
}

// Update admission
export async function updatePatientAdmission(
  id: string,
  updates: Partial<PatientAdmission>
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_patient_admissions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Error updating admission:', error);
    return false;
  }

  return true;
}

// Discharge patient (inpatient) or complete visit (outpatient)
export async function dischargePatient(
  admissionId: string,
  dischargeData?: {
    discharge_disposition?: string;
    discharge_diagnosis_code?: string;
  }
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_patient_admissions')
    .update({
      is_active: false,
      actual_discharge: new Date().toISOString(),
      ...dischargeData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', admissionId);

  if (error) {
    console.error('Error discharging patient:', error);
    return false;
  }

  return true;
}

// Fetch care team for admission
export async function fetchCareTeam(admissionId: string): Promise<DutyAssignment[]> {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('monitoring_duty_assignments')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .lte('shift_start', now)
    .gte('shift_end', now);

  if (error) {
    console.error('Error fetching care team:', error);
    return [];
  }

  // Fetch staff profiles
  const teamWithProfiles = await Promise.all(
    (data || []).map(async (assignment) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url')
        .eq('id', assignment.staff_id)
        .single();

      return {
        ...assignment,
        staff_profile: profile || undefined,
      } as DutyAssignment;
    })
  );

  return teamWithProfiles;
}

// Assign staff to patient
export async function assignStaff(assignment: Omit<DutyAssignment, 'id'>): Promise<DutyAssignment | null> {
  const { data, error } = await supabase
    .from('monitoring_duty_assignments')
    .insert([assignment])
    .select()
    .single();

  if (error) {
    console.error('Error assigning staff:', error);
    throw error;
  }

  return data as DutyAssignment;
}

// Fetch assigned devices for patient
export async function fetchPatientDevices(admissionId: string): Promise<PatientDevice[]> {
  const { data, error } = await supabase
    .from('monitoring_patient_devices')
    .select('*')
    .eq('patient_admission_id', admissionId)
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching patient devices:', error);
    return [];
  }

  // Fetch device info
  const devicesWithInfo = await Promise.all(
    (data || []).map(async (pd) => {
      const { data: device } = await supabase
        .from('monitoring_devices')
        .select('manufacturer, model, device_type, serial_number, status')
        .eq('id', pd.device_id)
        .single();

      return {
        ...pd,
        device_info: device || undefined,
      } as PatientDevice;
    })
  );

  return devicesWithInfo;
}

// Assign device to patient
export async function assignDeviceToPatient(
  admissionId: string,
  deviceId: string,
  assignmentType: 'dedicated' | 'shared',
  assignedBy: string
): Promise<PatientDevice | null> {
  const { data, error } = await supabase
    .from('monitoring_patient_devices')
    .insert([{
      patient_admission_id: admissionId,
      device_id: deviceId,
      assignment_type: assignmentType,
      assigned_by: assignedBy,
      is_active: true,
    }])
    .select()
    .single();

  if (error) {
    console.error('Error assigning device:', error);
    throw error;
  }

  return data as PatientDevice;
}

// Unassign device from patient
export async function unassignDeviceFromPatient(
  patientDeviceId: string,
  unassignedBy: string
): Promise<boolean> {
  const { error } = await supabase
    .from('monitoring_patient_devices')
    .update({
      is_active: false,
      unassigned_at: new Date().toISOString(),
      unassigned_by: unassignedBy,
    })
    .eq('id', patientDeviceId);

  if (error) {
    console.error('Error unassigning device:', error);
    return false;
  }

  return true;
}

// Calculate patient age from DOB
export function calculateAge(dateOfBirth: string): number {
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

// Calculate days since admission
export function calculateLengthOfStay(admissionDate: string): number {
  const admission = new Date(admissionDate);
  const today = new Date();
  const diffTime = Math.abs(today.getTime() - admission.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}
