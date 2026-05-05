import { supabase } from '@/integrations/supabase/client';

export interface StandardDevice {
  id: string;
  manufacturer: string;
  model: string;
  device_type: string;
  device_category?: string;
  supported_parameters?: string[];
  connectivity_options?: string[];
  fhir_device_type?: string;
  is_portable: boolean;
  is_wearable: boolean;
  requires_calibration: boolean;
  calibration_frequency_days?: number;
  fda_clearance?: string;
  typical_accuracy?: string;
  battery_type?: string;
  wireless_protocols?: string[];
  image_url?: string;
  documentation_url?: string;
  is_active: boolean;
}

// Fetch all standard devices from catalog
export async function fetchStandardDevices(filters?: {
  device_type?: string;
  device_category?: string;
  is_portable?: boolean;
  is_wearable?: boolean;
}): Promise<StandardDevice[]> {
  let query = supabase
    .from('monitoring_standard_devices')
    .select('*')
    .eq('is_active', true)
    .order('manufacturer', { ascending: true });

  if (filters?.device_type) {
    query = query.eq('device_type', filters.device_type);
  }

  if (filters?.device_category) {
    query = query.eq('device_category', filters.device_category);
  }

  if (filters?.is_portable !== undefined) {
    query = query.eq('is_portable', filters.is_portable);
  }

  if (filters?.is_wearable !== undefined) {
    query = query.eq('is_wearable', filters.is_wearable);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching standard devices:', error);
    return [];
  }

  return (data || []) as StandardDevice[];
}

// Get device by ID
export async function getStandardDevice(id: string): Promise<StandardDevice | null> {
  const { data, error } = await supabase
    .from('monitoring_standard_devices')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching standard device:', error);
    return null;
  }

  return data as StandardDevice;
}

// Get device types for filter
export async function getDeviceTypes(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_standard_devices')
    .select('device_type')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching device types:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.device_type))].sort();
  return unique;
}

// Get device categories for filter
export async function getDeviceCategories(): Promise<string[]> {
  const { data, error } = await supabase
    .from('monitoring_standard_devices')
    .select('device_category')
    .eq('is_active', true)
    .not('device_category', 'is', null);

  if (error) {
    console.error('Error fetching device categories:', error);
    return [];
  }

  const unique = [...new Set((data || []).map(d => d.device_category).filter(Boolean))].sort();
  return unique as string[];
}

// Get portable devices (for outpatient use)
export async function getPortableDevices(): Promise<StandardDevice[]> {
  return fetchStandardDevices({ is_portable: true });
}

// Get wearable devices (for continuous monitoring)
export async function getWearableDevices(): Promise<StandardDevice[]> {
  return fetchStandardDevices({ is_wearable: true });
}

// Get devices by category
export async function getDevicesByCategory(category: string): Promise<StandardDevice[]> {
  return fetchStandardDevices({ device_category: category });
}

// Register a device instance from catalog
export async function registerDeviceFromCatalog(
  catalogId: string,
  deviceData: {
    serial_number: string;
    udi?: string;
    firmware_version?: string;
    location?: string;
    organization_id?: string;
  }
): Promise<any> {
  // Get catalog device info
  const catalogDevice = await getStandardDevice(catalogId);
  if (!catalogDevice) {
    throw new Error('Catalog device not found');
  }

  // Create device instance in monitoring_devices
  const { data, error } = await supabase
    .from('monitoring_devices')
    .insert([{
      manufacturer: catalogDevice.manufacturer,
      model: catalogDevice.model,
      device_type: catalogDevice.device_type,
      serial_number: deviceData.serial_number,
      udi: deviceData.udi,
      firmware_version: deviceData.firmware_version,
      location: deviceData.location,
      organization_id: deviceData.organization_id,
      connectivity_method: (catalogDevice.connectivity_options || [])[0],
      calibration_status: catalogDevice.requires_calibration ? 'required' : 'not_required',
      status: 'active',
    }])
    .select()
    .single();

  if (error) {
    console.error('Error registering device:', error);
    throw error;
  }

  return data;
}

// Get device icon based on category
export function getDeviceIcon(category?: string): string {
  switch (category) {
    case 'vital_monitor':
      return '🖥️';
    case 'pulse_ox':
      return '📟';
    case 'bp_monitor':
      return '🩸';
    case 'glucose_meter':
    case 'cgm':
      return '💉';
    case 'thermometer':
      return '🌡️';
    case 'ecg':
      return '📊';
    case 'scale':
      return '⚖️';
    case 'infusion_pump':
      return '💧';
    case 'ventilator':
      return '💨';
    case 'wearable':
      return '⌚';
    case 'smart_bed':
      return '🛏️';
    case 'lab_system':
      return '🧪';
    case 'imaging':
      return '📷';
    case 'ems_system':
      return '🚑';
    default:
      return '📱';
  }
}

// Format device display name
export function formatDeviceDisplayName(device: StandardDevice): string {
  return `${device.manufacturer} ${device.model}`;
}

// Check if device supports parameter
export function deviceSupportsParameter(device: StandardDevice, parameter: string): boolean {
  if (!device.supported_parameters) return false;
  const params = device.supported_parameters as string[];
  return params.some(p => p.toLowerCase().includes(parameter.toLowerCase()));
}
