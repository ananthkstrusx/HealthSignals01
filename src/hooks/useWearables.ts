
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { 
  UserWearableConnection, 
  UserMeasurementDevice, 
  WearablePlatform, 
  MeasurementDevice,
  WearablePlatformSettings,
  MeasurementDeviceSettings,
  DataSyncResult
} from '@/types/wearables';

export const useWearables = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [wearableConnections, setWearableConnections] = useState<UserWearableConnection[]>([]);
  const [measurementDevices, setMeasurementDevices] = useState<UserMeasurementDevice[]>([]);
  
  // Fetch user's wearable connections and devices
  const fetchUserConnections = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      // Fetch wearable platform connections
      const { data: wearableData, error: wearableError } = await supabase
        .from('user_wearable_connections')
        .select('*')
        .eq('user_id', user.id);
      
      if (wearableError) throw wearableError;
      
      // Fetch measurement devices
      const { data: deviceData, error: deviceError } = await supabase
        .from('user_measurement_devices')
        .select('*')
        .eq('user_id', user.id);
      
      if (deviceError) throw deviceError;
      
      // Transform the data to ensure settings is properly typed as Record<string, any>
      const typedWearableData = wearableData?.map(connection => ({
        ...connection,
        settings: connection.settings as Record<string, any>
      })) || [];
      
      const typedDeviceData = deviceData?.map(device => ({
        ...device,
        settings: device.settings as Record<string, any>
      })) || [];
      
      setWearableConnections(typedWearableData);
      setMeasurementDevices(typedDeviceData);
    } catch (error: any) {
      toast({
        title: 'Error fetching devices',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);
  
  // Connect to a wearable platform
  const connectWearablePlatform = async (platform: WearablePlatform, settings?: Partial<WearablePlatformSettings>) => {
    if (!user?.id) return;
    
    try {
      // In a real implementation, this would redirect to the OAuth flow
      // For now, we'll simulate a successful connection
      const defaultSettings: WearablePlatformSettings = {
        autoSync: true,
        syncFrequency: 'daily',
        dataTypesToSync: ['activity', 'heartrate', 'sleep'],
        notifications: true,
      };
      
      const { data, error } = await supabase
        .from('user_wearable_connections')
        .upsert({
          user_id: user.id,
          platform,
          is_connected: true,
          settings: { ...defaultSettings, ...settings },
          last_sync_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id, platform'
        });
      
      if (error) throw error;
      
      toast({
        title: 'Connection successful',
        description: `Successfully connected to ${platform}`,
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Connection failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Disconnect from a wearable platform
  const disconnectWearablePlatform = async (platform: WearablePlatform) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from('user_wearable_connections')
        .update({
          is_connected: false,
        })
        .eq('user_id', user.id)
        .eq('platform', platform);
      
      if (error) throw error;
      
      toast({
        title: 'Disconnected',
        description: `Successfully disconnected from ${platform}`,
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Disconnection failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Add a new measurement device
  const addMeasurementDevice = async (
    deviceType: MeasurementDevice, 
    deviceName: string,
    deviceInfo: {
      device_id?: string;
      model?: string;
      settings?: Partial<MeasurementDeviceSettings>;
    }
  ) => {
    if (!user?.id) return;
    
    try {
      const defaultSettings: MeasurementDeviceSettings = {
        defaultUnit: 'metric',
        autoConnect: true,
        notifications: true,
        customFields: {},
      };
      
      const { data, error } = await supabase
        .from('user_measurement_devices')
        .insert({
          user_id: user.id,
          device_type: deviceType,
          device_name: deviceName,
          device_id: deviceInfo.device_id,
          model: deviceInfo.model,
          is_active: true,
          last_connected_at: new Date().toISOString(),
          settings: { ...defaultSettings, ...deviceInfo.settings },
        });
      
      if (error) throw error;
      
      toast({
        title: 'Device added',
        description: `${deviceName} has been added to your devices`,
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Failed to add device',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Update a measurement device
  const updateMeasurementDevice = async (
    deviceId: string,
    updates: Partial<UserMeasurementDevice>
  ) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from('user_measurement_devices')
        .update(updates)
        .eq('id', deviceId)
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      toast({
        title: 'Device updated',
        description: 'Device settings have been updated',
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Remove a measurement device
  const removeMeasurementDevice = async (deviceId: string) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from('user_measurement_devices')
        .delete()
        .eq('id', deviceId)
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      toast({
        title: 'Device removed',
        description: 'Device has been removed from your account',
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Remove failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Sync data from a wearable platform
  const syncWearableData = async (platform: WearablePlatform): Promise<DataSyncResult> => {
    if (!user?.id) {
      return { 
        success: false, 
        recordsCount: 0, 
        dataTypes: [],
        errorMessage: 'User not authenticated' 
      };
    }
    
    setSyncing(true);
    try {
      // Find the connection for this platform
      const connection = wearableConnections.find(c => c.platform === platform);
      if (!connection || !connection.is_connected) {
        throw new Error('Platform not connected');
      }
      
      // In a real implementation, we would call the platform's API to sync data
      // For now, we'll simulate a successful sync
      const syncedDataTypes = connection.settings.dataTypesToSync || ['activity', 'heartrate', 'sleep'];
      const recordsCount = Math.floor(Math.random() * 50) + 10;
      
      // Log the sync in the database
      const { data, error } = await supabase
        .from('health_data_syncs')
        .insert({
          user_id: user.id,
          source: platform,
          data_types: syncedDataTypes,
          records_count: recordsCount,
          status: 'completed',
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
        });
      
      if (error) throw error;
      
      // Update the last sync time for the platform
      await supabase
        .from('user_wearable_connections')
        .update({
          last_sync_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('platform', platform);
      
      toast({
        title: 'Sync complete',
        description: `Successfully synced ${recordsCount} records from ${platform}`,
      });
      
      await fetchUserConnections();
      
      return {
        success: true,
        recordsCount,
        dataTypes: syncedDataTypes,
      };
    } catch (error: any) {
      toast({
        title: 'Sync failed',
        description: error.message,
        variant: 'destructive',
      });
      
      return {
        success: false,
        recordsCount: 0,
        dataTypes: [],
        errorMessage: error.message,
      };
    } finally {
      setSyncing(false);
    }
  };
  
  // Update settings for a wearable platform
  const updateWearableSettings = async (
    platform: WearablePlatform, 
    settings: Partial<WearablePlatformSettings>
  ) => {
    if (!user?.id) return false;
    
    try {
      const connection = wearableConnections.find(c => c.platform === platform);
      if (!connection) {
        throw new Error('Connection not found');
      }
      
      const updatedSettings = { ...connection.settings, ...settings };
      
      const { error } = await supabase
        .from('user_wearable_connections')
        .update({
          settings: updatedSettings,
        })
        .eq('user_id', user.id)
        .eq('platform', platform);
      
      if (error) throw error;
      
      toast({
        title: 'Settings updated',
        description: `Successfully updated settings for ${platform}`,
      });
      
      await fetchUserConnections();
      return true;
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    }
  };
  
  // Load connections when component mounts
  useEffect(() => {
    if (user?.id) {
      fetchUserConnections();
    }
  }, [user, fetchUserConnections]);
  
  return {
    loading,
    syncing,
    wearableConnections,
    measurementDevices,
    connectWearablePlatform,
    disconnectWearablePlatform,
    addMeasurementDevice,
    updateMeasurementDevice,
    removeMeasurementDevice,
    syncWearableData,
    updateWearableSettings,
    fetchUserConnections
  };
};
