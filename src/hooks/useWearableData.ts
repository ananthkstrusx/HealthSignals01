
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { 
  WearableHealthData, 
  DeviceMeasurementData, 
  DataTimeRange 
} from '@/types/wearables';

export const useWearableData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [wearableData, setWearableData] = useState<WearableHealthData[]>([]);
  const [deviceData, setDeviceData] = useState<DeviceMeasurementData[]>([]);
  const [timeRange, setTimeRange] = useState<DataTimeRange>('7d');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [selectedDataTypes, setSelectedDataTypes] = useState<string[]>([]);
  const [availableDataTypes, setAvailableDataTypes] = useState<string[]>([]);

  // Calculate the date range based on the selected time range
  const getDateRange = useCallback(() => {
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
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    return {
      start: startDate.toISOString(),
      end: now.toISOString()
    };
  }, [timeRange]);

  // Fetch wearable health data
  const fetchWearableData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const { start, end } = getDateRange();
      
      // Build the query based on filters
      let query = supabase
        .from('wearable_health_data')
        .select('*')
        .eq('user_id', user.id)
        .gte('timestamp', start)
        .lte('timestamp', end)
        .order('timestamp', { ascending: false });
      
      // Apply platform filter if selected
      if (selectedPlatforms.length > 0) {
        query = query.in('platform', selectedPlatforms);
      }

      // Apply data type filter if selected
      if (selectedDataTypes.length > 0) {
        query = query.in('data_type', selectedDataTypes);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transform data to ensure metadata is properly typed
      const typedData = data?.map(item => ({
        ...item,
        metadata: item.metadata as Record<string, any>
      })) || [];

      setWearableData(typedData);
      
      // Extract unique data types for filters
      const dataTypes = Array.from(new Set(typedData.map(item => item.data_type)));
      setAvailableDataTypes(dataTypes);
      
    } catch (error: any) {
      toast({
        title: 'Error fetching wearable data',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, getDateRange, selectedPlatforms, selectedDataTypes, toast]);

  // Fetch device measurement data
  const fetchDeviceData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const { start, end } = getDateRange();
      
      // Build the query based on filters
      let query = supabase
        .from('device_measurement_data')
        .select('*')
        .eq('user_id', user.id)
        .gte('timestamp', start)
        .lte('timestamp', end)
        .order('timestamp', { ascending: false });
      
      // Apply device filter if selected
      if (selectedDevices.length > 0) {
        query = query.in('device_type', selectedDevices);
      }

      // Apply data type filter if selected
      if (selectedDataTypes.length > 0) {
        query = query.in('measurement_type', selectedDataTypes);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transform data to ensure metadata is properly typed
      const typedData = data?.map(item => ({
        ...item,
        metadata: item.metadata as Record<string, any>
      })) || [];

      setDeviceData(typedData);
      
      // Extract unique data types for filters
      const deviceDataTypes = Array.from(new Set(typedData.map(item => item.measurement_type)));
      setAvailableDataTypes(prev => Array.from(new Set([...prev, ...deviceDataTypes])));
      
    } catch (error: any) {
      toast({
        title: 'Error fetching device data',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, getDateRange, selectedDevices, selectedDataTypes, toast]);

  // Add mock data for testing
  const addMockData = useCallback(async () => {
    if (!user?.id) return;

    try {
      // Add mock wearable data
      const mockWearableData = [
        {
          user_id: user.id,
          platform: 'fitbit',
          data_type: 'heart_rate',
          timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
          value: 72,
          unit: 'bpm',
          metadata: { confidence: 0.95, source: 'wrist_sensor' }
        },
        {
          user_id: user.id,
          platform: 'fitbit',
          data_type: 'steps',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          value: 8500,
          unit: 'steps',
          metadata: { source: 'pedometer' }
        },
        {
          user_id: user.id,
          platform: 'apple_health',
          data_type: 'sleep',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
          value: 480,
          unit: 'minutes',
          metadata: { quality: 'good', deep_sleep: 120, rem_sleep: 180, light_sleep: 180 }
        }
      ];

      const { error: wearableError } = await supabase
        .from('wearable_health_data')
        .insert(mockWearableData);

      if (wearableError) throw wearableError;

      // Add mock device data
      const mockDeviceData = [
        {
          user_id: user.id,
          device_type: 'omron',
          measurement_type: 'blood_pressure_systolic',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
          value: 120,
          unit: 'mmHg',
          metadata: { diastolic: 80, pulse: 72 }
        },
        {
          user_id: user.id,
          device_type: 'withings',
          measurement_type: 'weight',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
          value: 70.5,
          unit: 'kg',
          metadata: { body_fat: 22, muscle_mass: 55 }
        }
      ];

      const { error: deviceError } = await supabase
        .from('device_measurement_data')
        .insert(mockDeviceData);

      if (deviceError) throw deviceError;

      toast({
        title: 'Demo data added',
        description: 'Mock health data has been added to your account for demonstration purposes.'
      });

      // Refresh data
      fetchWearableData();
      fetchDeviceData();
      
    } catch (error: any) {
      toast({
        title: 'Error adding mock data',
        description: error.message,
        variant: 'destructive',
      });
    }
  }, [user, fetchWearableData, fetchDeviceData, toast]);

  // Load data when component mounts or filters change
  useEffect(() => {
    if (user?.id) {
      fetchWearableData();
      fetchDeviceData();
    }
  }, [user, timeRange, selectedPlatforms, selectedDevices, selectedDataTypes, fetchWearableData, fetchDeviceData]);

  return {
    loading,
    wearableData,
    deviceData,
    timeRange,
    setTimeRange,
    selectedPlatforms,
    setSelectedPlatforms,
    selectedDevices,
    setSelectedDevices,
    selectedDataTypes,
    setSelectedDataTypes,
    availableDataTypes,
    addMockData,
    refreshData: () => {
      fetchWearableData();
      fetchDeviceData();
    }
  };
};
