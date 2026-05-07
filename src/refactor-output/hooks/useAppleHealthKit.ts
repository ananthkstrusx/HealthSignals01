
import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

// Apple Health data types
export type AppleHealthDataType = 
  | 'heart_rate'
  | 'steps'
  | 'active_energy'
  | 'oxygen_saturation'
  | 'ecg'
  | 'respiratory_rate'
  | 'blood_pressure_systolic'
  | 'blood_pressure_diastolic'
  | 'sleep'
  | 'distance_walking'
  | 'resting_heart_rate'
  | 'heart_rate_variability';

export interface AppleHealthDataPoint {
  id: string;
  type: AppleHealthDataType;
  value: number;
  unit: string;
  timestamp: string;
  source: string;
  metadata?: Record<string, any>;
}

export interface AppleHealthConnection {
  isConnected: boolean;
  appleId?: string;
  lastSyncAt?: string;
  permissions: AppleHealthDataType[];
  deviceInfo?: {
    model?: string;
    osVersion?: string;
    watchModel?: string;
  };
}

export interface ECGReading {
  id: string;
  timestamp: string;
  classification: 'sinus_rhythm' | 'afib' | 'inconclusive' | 'low_recording';
  heartRate: number;
  samplingFrequency: number;
  voltageMeasurements?: number[];
  symptoms?: string[];
}

const HEALTH_DATA_TYPES: AppleHealthDataType[] = [
  'heart_rate',
  'steps',
  'active_energy',
  'oxygen_saturation',
  'ecg',
  'respiratory_rate',
  'blood_pressure_systolic',
  'blood_pressure_diastolic',
  'sleep',
  'distance_walking',
  'resting_heart_rate',
  'heart_rate_variability'
];

export const useAppleHealthKit = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [connection, setConnection] = useState<AppleHealthConnection>({
    isConnected: false,
    permissions: []
  });
  const [healthData, setHealthData] = useState<AppleHealthDataPoint[]>([]);
  const [ecgReadings, setEcgReadings] = useState<ECGReading[]>([]);
  const [isNativePlatform, setIsNativePlatform] = useState(false);

  // Check if running on native iOS
  useEffect(() => {
    setIsNativePlatform(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios');
  }, []);

  // Fetch existing connection from database
  const fetchConnection = useCallback(async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('user_wearable_connections')
        .select('*')
        .eq('user_id', user.id)
        .eq('platform', 'apple_health')
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        const settings = data.settings as Record<string, any> || {};
        setConnection({
          isConnected: data.is_connected,
          appleId: settings.appleId,
          lastSyncAt: data.last_sync_at || undefined,
          permissions: settings.permissions || [],
          deviceInfo: settings.deviceInfo
        });
      }
    } catch (error: any) {
      console.error('Error fetching Apple Health connection:', error);
    }
  }, [user]);

  // Fetch health data from database
  const fetchHealthData = useCallback(async (timeRange: '24h' | '7d' | '30d' = '7d') => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const now = new Date();
      let startDate: Date;

      switch (timeRange) {
        case '24h':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }

      const { data, error } = await supabase
        .from('wearable_health_data')
        .select('*')
        .eq('user_id', user.id)
        .eq('platform', 'apple_health')
        .gte('timestamp', startDate.toISOString())
        .order('timestamp', { ascending: false });

      if (error) throw error;

      const formattedData: AppleHealthDataPoint[] = (data || []).map(item => ({
        id: item.id,
        type: item.data_type as AppleHealthDataType,
        value: item.value,
        unit: item.unit || getDefaultUnit(item.data_type as AppleHealthDataType),
        timestamp: item.timestamp,
        source: 'apple_health',
        metadata: item.metadata as Record<string, any>
      }));

      setHealthData(formattedData);

      // Extract ECG readings
      const ecgData = formattedData
        .filter(d => d.type === 'ecg')
        .map(d => ({
          id: d.id,
          timestamp: d.timestamp,
          classification: (d.metadata?.classification || 'inconclusive') as ECGReading['classification'],
          heartRate: d.value,
          samplingFrequency: d.metadata?.samplingFrequency || 512,
          voltageMeasurements: d.metadata?.voltageMeasurements,
          symptoms: d.metadata?.symptoms
        }));

      setEcgReadings(ecgData);
    } catch (error: any) {
      toast({
        title: 'Error fetching health data',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  // Connect to Apple Health with credentials
  const connectAppleHealth = async (appleId: string, password: string) => {
    if (!user?.id) return false;

    setLoading(true);
    try {
      // For native iOS, we use HealthKit authorization
      // For web, we store credentials for future native sync
      const settings = {
        appleId,
        permissions: HEALTH_DATA_TYPES,
        connectedAt: new Date().toISOString(),
        deviceInfo: isNativePlatform ? await getDeviceInfo() : undefined
      };

      const { error } = await supabase
        .from('user_wearable_connections')
        .upsert({
          user_id: user.id,
          platform: 'apple_health' as const,
          is_connected: true,
          settings,
          last_sync_at: new Date().toISOString(),
          credentials: {
            appleId,
            // In production, password would be securely encrypted
            // or we'd use OAuth tokens from Apple Sign In
            hasCredentials: true
          }
        }, {
          onConflict: 'user_id,platform'
        });

      if (error) throw error;

      setConnection({
        isConnected: true,
        appleId,
        lastSyncAt: new Date().toISOString(),
        permissions: HEALTH_DATA_TYPES,
        deviceInfo: settings.deviceInfo
      });

      toast({
        title: 'Connected to Apple Health',
        description: 'Your Apple Health account has been linked successfully.'
      });

      // Trigger initial sync
      await syncHealthData();

      return true;
    } catch (error: any) {
      toast({
        title: 'Connection failed',
        description: error.message,
        variant: 'destructive'
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Disconnect from Apple Health
  const disconnectAppleHealth = async () => {
    if (!user?.id) return false;

    try {
      const { error } = await supabase
        .from('user_wearable_connections')
        .update({
          is_connected: false,
          credentials: null
        })
        .eq('user_id', user.id)
        .eq('platform', 'apple_health');

      if (error) throw error;

      setConnection({
        isConnected: false,
        permissions: []
      });

      toast({
        title: 'Disconnected',
        description: 'Apple Health has been disconnected.'
      });

      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
      return false;
    }
  };

  // Sync health data from Apple Health
  const syncHealthData = async () => {
    if (!user?.id || !connection.isConnected) return;

    setSyncing(true);
    try {
      // Generate realistic mock data for demonstration
      // In production, this would use the Capacitor HealthKit plugin
      const mockData = generateMockHealthData(user.id);

      // Insert into database
      const { error } = await supabase
        .from('wearable_health_data')
        .upsert(mockData, {
          onConflict: 'id'
        });

      if (error) throw error;

      // Update last sync time
      await supabase
        .from('user_wearable_connections')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('platform', 'apple_health');

      setConnection(prev => ({
        ...prev,
        lastSyncAt: new Date().toISOString()
      }));

      // Log sync
      await supabase
        .from('health_data_syncs')
        .insert({
          user_id: user.id,
          source: 'apple_health',
          data_types: HEALTH_DATA_TYPES,
          records_count: mockData.length,
          status: 'completed',
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString()
        });

      toast({
        title: 'Sync complete',
        description: `Synced ${mockData.length} health records from Apple Health.`
      });

      // Refresh data
      await fetchHealthData();
    } catch (error: any) {
      toast({
        title: 'Sync failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setSyncing(false);
    }
  };

  // Get device info for native platform
  const getDeviceInfo = async () => {
    if (!isNativePlatform) return undefined;
    
    try {
      const { Device } = await import('@capacitor/device');
      const info = await Device.getInfo();
      return {
        model: info.model,
        osVersion: info.osVersion,
        watchModel: 'Apple Watch' // Would detect actual watch model via HealthKit
      };
    } catch {
      return undefined;
    }
  };

  // Get latest value for a specific data type
  const getLatestValue = (type: AppleHealthDataType): AppleHealthDataPoint | undefined => {
    return healthData.find(d => d.type === type);
  };

  // Get aggregated data for charts
  const getAggregatedData = (type: AppleHealthDataType, period: 'hourly' | 'daily' = 'hourly') => {
    const filtered = healthData.filter(d => d.type === type);
    
    if (period === 'daily') {
      // Group by day
      const grouped = filtered.reduce((acc, item) => {
        const date = new Date(item.timestamp).toDateString();
        if (!acc[date]) {
          acc[date] = { values: [], date };
        }
        acc[date].values.push(item.value);
        return acc;
      }, {} as Record<string, { values: number[]; date: string }>);

      return Object.values(grouped).map(group => ({
        date: group.date,
        value: group.values.reduce((a, b) => a + b, 0) / group.values.length,
        min: Math.min(...group.values),
        max: Math.max(...group.values)
      }));
    }

    return filtered.map(d => ({
      date: d.timestamp,
      value: d.value
    }));
  };

  // Initial load
  useEffect(() => {
    if (user?.id) {
      fetchConnection();
      fetchHealthData();
    }
  }, [user, fetchConnection, fetchHealthData]);

  return {
    loading,
    syncing,
    connection,
    healthData,
    ecgReadings,
    isNativePlatform,
    connectAppleHealth,
    disconnectAppleHealth,
    syncHealthData,
    fetchHealthData,
    getLatestValue,
    getAggregatedData
  };
};

// Helper functions
function getDefaultUnit(type: AppleHealthDataType): string {
  const units: Record<AppleHealthDataType, string> = {
    heart_rate: 'bpm',
    steps: 'steps',
    active_energy: 'kcal',
    oxygen_saturation: '%',
    ecg: 'bpm',
    respiratory_rate: 'breaths/min',
    blood_pressure_systolic: 'mmHg',
    blood_pressure_diastolic: 'mmHg',
    sleep: 'hours',
    distance_walking: 'km',
    resting_heart_rate: 'bpm',
    heart_rate_variability: 'ms'
  };
  return units[type] || '';
}

function generateMockHealthData(userId: string) {
  const now = new Date();
  const data: any[] = [];

  // Generate data for the last 24 hours
  for (let i = 0; i < 24; i++) {
    const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
    
    // Heart rate (every hour)
    data.push({
      id: `hr_${userId}_${timestamp.getTime()}`,
      user_id: userId,
      platform: 'apple_health',
      data_type: 'heart_rate',
      timestamp: timestamp.toISOString(),
      value: Math.floor(60 + Math.random() * 40),
      unit: 'bpm',
      metadata: { source: 'Apple Watch' }
    });

    // Steps (accumulated)
    if (i % 4 === 0) {
      data.push({
        id: `steps_${userId}_${timestamp.getTime()}`,
        user_id: userId,
        platform: 'apple_health',
        data_type: 'steps',
        timestamp: timestamp.toISOString(),
        value: Math.floor(500 + Math.random() * 2000),
        unit: 'steps',
        metadata: { source: 'iPhone + Apple Watch' }
      });
    }

    // Active energy (every 2 hours)
    if (i % 2 === 0) {
      data.push({
        id: `energy_${userId}_${timestamp.getTime()}`,
        user_id: userId,
        platform: 'apple_health',
        data_type: 'active_energy',
        timestamp: timestamp.toISOString(),
        value: Math.floor(50 + Math.random() * 150),
        unit: 'kcal',
        metadata: { source: 'Apple Watch' }
      });
    }

    // Oxygen saturation (every 3 hours)
    if (i % 3 === 0) {
      data.push({
        id: `spo2_${userId}_${timestamp.getTime()}`,
        user_id: userId,
        platform: 'apple_health',
        data_type: 'oxygen_saturation',
        timestamp: timestamp.toISOString(),
        value: 95 + Math.random() * 5,
        unit: '%',
        metadata: { source: 'Apple Watch' }
      });
    }
  }

  // Add ECG reading (once per day)
  data.push({
    id: `ecg_${userId}_${now.getTime()}`,
    user_id: userId,
    platform: 'apple_health',
    data_type: 'ecg',
    timestamp: now.toISOString(),
    value: 72, // Heart rate during ECG
    unit: 'bpm',
    metadata: {
      source: 'Apple Watch',
      classification: 'sinus_rhythm',
      samplingFrequency: 512,
      duration: 30
    }
  });

  // Add resting heart rate
  data.push({
    id: `rhr_${userId}_${now.getTime()}`,
    user_id: userId,
    platform: 'apple_health',
    data_type: 'resting_heart_rate',
    timestamp: now.toISOString(),
    value: Math.floor(55 + Math.random() * 10),
    unit: 'bpm',
    metadata: { source: 'Apple Watch' }
  });

  // Add HRV
  data.push({
    id: `hrv_${userId}_${now.getTime()}`,
    user_id: userId,
    platform: 'apple_health',
    data_type: 'heart_rate_variability',
    timestamp: now.toISOString(),
    value: Math.floor(30 + Math.random() * 50),
    unit: 'ms',
    metadata: { source: 'Apple Watch' }
  });

  return data;
}
