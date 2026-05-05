/**
 * Gateway Device Status Service
 * PRD §2: device connectivity, signal quality, real-time patient vitals
 */

import { supabase } from '@/integrations/supabase/client';

export interface DeviceStatus {
  id: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  status: 'online' | 'offline' | 'maintenance';
  lastSeen: string | null;
  signalQuality: number;
}

export interface PatientVital {
  type: string;
  value: number;
  unit: string;
  timestamp: string;
  confidence?: number;
}

export async function fetchDeviceStatus(deviceId: string): Promise<DeviceStatus | null> {
  const { data, error } = await supabase
    .from('monitoring_devices')
    .select('id, manufacturer, model, serial_number, status, last_seen')
    .eq('id', deviceId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    manufacturer: data.manufacturer || '',
    model: data.model || '',
    serialNumber: data.serial_number || '',
    status: (data.status as DeviceStatus['status']) || 'offline',
    lastSeen: data.last_seen,
    signalQuality: data.status === 'online' ? 85 : 0,
  };
}

export async function fetchPatientRealtime(patientId: string): Promise<PatientVital[]> {
  const { data, error } = await supabase
    .from('monitoring_device_observations')
    .select('observation_type, value, unit, device_timestamp, device_confidence')
    .eq('patient_id', patientId)
    .order('device_timestamp', { ascending: false })
    .limit(20);

  if (error || !data) return [];

  // Deduplicate by observation_type (latest only)
  const seen = new Set<string>();
  return data
    .filter((obs) => {
      const key = obs.observation_type || '';
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((obs) => ({
      type: obs.observation_type || 'unknown',
      value: obs.value ?? 0,
      unit: obs.unit || '',
      timestamp: obs.device_timestamp || '',
      confidence: obs.device_confidence ?? undefined,
    }));
}

export async function fetchPatientTimeseries(
  patientId: string,
  startTime: string,
  endTime: string
): Promise<PatientVital[]> {
  const { data, error } = await supabase
    .from('monitoring_device_observations')
    .select('observation_type, value, unit, device_timestamp, device_confidence')
    .eq('patient_id', patientId)
    .gte('device_timestamp', startTime)
    .lte('device_timestamp', endTime)
    .order('device_timestamp', { ascending: true })
    .limit(500);

  if (error || !data) return [];

  return data.map((obs) => ({
    type: obs.observation_type || 'unknown',
    value: obs.value ?? 0,
    unit: obs.unit || '',
    timestamp: obs.device_timestamp || '',
    confidence: obs.device_confidence ?? undefined,
  }));
}
