import { supabase } from "@/integrations/supabase/client";

export interface MonitoringDevice {
  id: string;
  udi?: string;
  manufacturer: string;
  model: string;
  serial_number?: string;
  firmware_version?: string;
  device_type: string;
  connectivity?: any[];
  location?: { bed?: string; room?: string };
  calibration_date?: string;
  last_seen?: string;
  status: 'online' | 'offline' | 'maintenance';
  certificate_expiry?: string;
  organization_id?: string;
  created_at: string;
  updated_at: string;
}

export interface DeviceObservation {
  id: string;
  patient_id?: string;
  device_id?: string;
  observation_type: string;
  observation_code?: string;
  value: number;
  unit: string;
  device_timestamp: string;
  ingestion_timestamp: string;
  device_confidence?: number;
  quality_flags?: Record<string, any>;
  metadata?: Record<string, any>;
  created_at: string;
  monitoring_devices?: MonitoringDevice;
}

export interface ValidationRecord {
  id: string;
  screening_id: string;
  screening_type: string;
  screening_value: number;
  screening_confidence?: number;
  observation_id?: string;
  device_value: number;
  device_confidence?: number;
  difference: number;
  abs_difference: number;
  within_threshold?: boolean;
  threshold_value?: number;
  pairing_window_seconds: number;
  biomarker_name: string;
  analysis?: Record<string, any>;
  patient_id?: string;
  validated_by?: string;
  validated_at?: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'flagged';
  created_at: string;
}

export interface ClinicianEvent {
  id: string;
  validation_record_id: string;
  event_type: 'confirm' | 'override' | 'flag' | 'reject';
  actor_id: string;
  actor_role?: string;
  notes?: string;
  override_value?: number;
  quality_issue_type?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface BlandAltmanStats {
  mean_bias: number;
  std_deviation: number;
  upper_loa: number;
  lower_loa: number;
  correlation_coefficient: number;
  n_pairs: number;
  mean_absolute_error: number;
}

export interface ValidationThreshold {
  id: string;
  biomarker_name: string;
  threshold_value: number;
  threshold_unit?: string;
  threshold_type: 'absolute' | 'percentage';
  device_type?: string;
  organization_id?: string;
  active: boolean;
  created_at: string;
}

// Device operations
export async function fetchDevices(filters?: {
  device_type?: string;
  status?: string;
  organization_id?: string;
}): Promise<MonitoringDevice[]> {
  const { data } = await supabase.functions.invoke('monitoring-devices', {
    body: {},
    method: 'GET',
  });
  
  // For GET requests, use direct query
  let query = supabase
    .from('monitoring_devices')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.device_type) query = query.eq('device_type', filters.device_type);
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.organization_id) query = query.eq('organization_id', filters.organization_id);

  const { data: devices, error } = await query;
  if (error) throw error;
  return (devices || []) as MonitoringDevice[];
}

export async function registerDevice(device: Partial<MonitoringDevice>): Promise<MonitoringDevice> {
  const { data, error } = await supabase.functions.invoke('monitoring-devices', {
    body: device,
  });
  if (error) throw error;
  return data.device;
}

export async function updateDevice(id: string, updates: Partial<MonitoringDevice>): Promise<MonitoringDevice> {
  const { data, error } = await supabase.functions.invoke('monitoring-devices', {
    body: { id, ...updates },
    method: 'PATCH',
  });
  if (error) throw error;
  return data.device;
}

// Observation operations
export async function fetchObservations(filters: {
  patient_id?: string;
  device_id?: string;
  start_time?: string;
  end_time?: string;
  limit?: number;
}): Promise<DeviceObservation[]> {
  let query = supabase
    .from('monitoring_device_observations')
    .select('*, monitoring_devices(manufacturer, model, serial_number)')
    .order('device_timestamp', { ascending: false })
    .limit(filters.limit || 100);

  if (filters.patient_id) query = query.eq('patient_id', filters.patient_id);
  if (filters.device_id) query = query.eq('device_id', filters.device_id);
  if (filters.start_time) query = query.gte('device_timestamp', filters.start_time);
  if (filters.end_time) query = query.lte('device_timestamp', filters.end_time);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as DeviceObservation[];
}

export async function ingestObservation(observation: Partial<DeviceObservation>): Promise<DeviceObservation> {
  const { data, error } = await supabase.functions.invoke('monitoring-observations', {
    body: observation,
  });
  if (error) throw error;
  return data.observation;
}

// Validation operations
export async function fetchValidations(filters: {
  patient_id?: string;
  biomarker_name?: string;
  status?: string;
  screening_type?: string;
  compute_stats?: boolean;
  limit?: number;
}): Promise<{ validations: ValidationRecord[]; stats?: BlandAltmanStats }> {
  let query = supabase
    .from('monitoring_validation_records')
    .select('*, monitoring_device_observations(device_id, observation_type, metadata)')
    .order('created_at', { ascending: false })
    .limit(filters.limit || 100);

  if (filters.patient_id) query = query.eq('patient_id', filters.patient_id);
  if (filters.biomarker_name) query = query.eq('biomarker_name', filters.biomarker_name);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.screening_type) query = query.eq('screening_type', filters.screening_type);

  const { data, error } = await query;
  if (error) throw error;

  let stats: BlandAltmanStats | undefined;
  if (filters.compute_stats && data && data.length >= 2) {
    stats = computeBlandAltmanStats(data as ValidationRecord[]);
  }

  return { validations: (data || []) as ValidationRecord[], stats };
}

export async function createValidation(validation: Partial<ValidationRecord>): Promise<ValidationRecord> {
  const { data, error } = await supabase.functions.invoke('monitoring-validations', {
    body: validation,
  });
  if (error) throw error;
  return data.validation;
}

// Clinician event operations
export async function submitClinicianEvent(event: {
  validation_record_id: string;
  event_type: 'confirm' | 'override' | 'flag' | 'reject';
  notes?: string;
  override_value?: number;
  quality_issue_type?: string;
}): Promise<ClinicianEvent> {
  const { data, error } = await supabase.functions.invoke('monitoring-events', {
    body: event,
  });
  if (error) throw error;
  return data.event;
}

export async function fetchClinicianEvents(filters: {
  validation_record_id?: string;
  actor_id?: string;
  event_type?: string;
  limit?: number;
}): Promise<ClinicianEvent[]> {
  let query = supabase
    .from('monitoring_clinician_events')
    .select('*, monitoring_validation_records(biomarker_name, screening_type, status)')
    .order('timestamp', { ascending: false })
    .limit(filters.limit || 100);

  if (filters.validation_record_id) query = query.eq('validation_record_id', filters.validation_record_id);
  if (filters.actor_id) query = query.eq('actor_id', filters.actor_id);
  if (filters.event_type) query = query.eq('event_type', filters.event_type);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as ClinicianEvent[];
}

// Threshold operations
export async function fetchThresholds(): Promise<ValidationThreshold[]> {
  const { data, error } = await supabase
    .from('monitoring_validation_thresholds')
    .select('*')
    .eq('active', true)
    .order('biomarker_name');

  if (error) throw error;
  return (data || []) as ValidationThreshold[];
}

export async function updateThreshold(id: string, updates: Partial<ValidationThreshold>): Promise<ValidationThreshold> {
  const { data, error } = await supabase
    .from('monitoring_validation_thresholds')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as ValidationThreshold;
}

// Helper function to compute Bland-Altman statistics
export function computeBlandAltmanStats(validations: ValidationRecord[]): BlandAltmanStats {
  const pairs = validations.map(v => ({
    device_value: v.device_value,
    screening_value: v.screening_value,
  }));

  const differences = pairs.map(p => p.device_value - p.screening_value);
  const meanDiff = differences.reduce((a, b) => a + b, 0) / differences.length;
  const variance = differences.reduce((sum, d) => sum + Math.pow(d - meanDiff, 2), 0) / (differences.length - 1);
  const stdDiff = Math.sqrt(variance);

  // Correlation coefficient
  const meanScreening = pairs.reduce((a, p) => a + p.screening_value, 0) / pairs.length;
  const meanDevice = pairs.reduce((a, p) => a + p.device_value, 0) / pairs.length;

  let numerator = 0;
  let denomScreening = 0;
  let denomDevice = 0;

  for (const p of pairs) {
    const diffScreening = p.screening_value - meanScreening;
    const diffDevice = p.device_value - meanDevice;
    numerator += diffScreening * diffDevice;
    denomScreening += diffScreening * diffScreening;
    denomDevice += diffDevice * diffDevice;
  }

  const correlation = denomScreening > 0 && denomDevice > 0
    ? numerator / Math.sqrt(denomScreening * denomDevice)
    : 0;

  return {
    mean_bias: meanDiff,
    std_deviation: stdDiff,
    upper_loa: meanDiff + 1.96 * stdDiff,
    lower_loa: meanDiff - 1.96 * stdDiff,
    correlation_coefficient: correlation,
    n_pairs: pairs.length,
    mean_absolute_error: differences.reduce((a, d) => a + Math.abs(d), 0) / differences.length,
  };
}
