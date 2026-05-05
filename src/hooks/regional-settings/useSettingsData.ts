
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { RegionalSettings } from '@/types/regional-settings';

/**
 * Hook for loading and updating regional settings data
 */
export const useSettingsData = () => {
  const [settings, setSettings] = useState<RegionalSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const loadSettings = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Loading regional settings for user:', user.id);

      // Call the stored function to get or create settings
      const { data, error } = await supabase
        .rpc('get_or_create_regional_settings', {
          p_user_id: user.id
        });

      if (error) {
        console.error('RPC error:', error);
        throw error;
      }

      if (data && data.length > 0) {
        console.log('Regional settings loaded:', data[0]);
        setSettings(data[0] as RegionalSettings);
      } else {
        console.warn('No settings returned from get_or_create_regional_settings');
        
        // Fallback: create settings directly if the RPC didn't work
        const { data: newSettings, error: insertError } = await supabase
          .from('regional_settings')
          .insert({
            user_id: user.id,
            region: 'North America',
            currency: 'USD',
            language: 'en',
            auto_detect_region: true
          })
          .select('*')
          .single();
          
        if (insertError) {
          console.error('Insert error:', insertError);
          throw insertError;
        }
        
        if (newSettings) {
          console.log('Created new regional settings:', newSettings);
          setSettings(newSettings as RegionalSettings);
        }
      }
    } catch (error: any) {
      console.error('Error loading regional settings:', error.message);
      toast({
        title: 'Error loading settings',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const updateSettings = async (newSettings: Partial<RegionalSettings>) => {
    if (!user?.id || !settings?.id) {
      console.error('Cannot update settings: user not authenticated or settings not loaded');
      toast({
        title: 'Error',
        description: 'User not authenticated or settings not loaded',
        variant: 'destructive'
      });
      return;
    }

    try {
      setUpdating(true);
      console.log('Updating regional settings:', newSettings);

      // Important: Only update fields that actually exist in the database schema
      const updateData: Partial<RegionalSettings> = {};
      
      if (newSettings.region) updateData.region = newSettings.region;
      if (newSettings.country !== undefined) updateData.country = newSettings.country;
      if (newSettings.state !== undefined) updateData.state = newSettings.state;
      if (newSettings.city !== undefined) updateData.city = newSettings.city;
      if (newSettings.currency) updateData.currency = newSettings.currency;
      if (newSettings.language) updateData.language = newSettings.language;
      if (newSettings.temperature_unit) updateData.temperature_unit = newSettings.temperature_unit;
      if (newSettings.auto_detect_region !== undefined) {
        updateData.auto_detect_region = newSettings.auto_detect_region;
      }

      // Update regional_settings table
      const { data, error } = await supabase
        .from('regional_settings')
        .update(updateData)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error) {
        console.error('Update error:', error);
        throw error;
      }

      // Also update the profiles table with location data
      const profileUpdateData: any = {};
      if (newSettings.country !== undefined) profileUpdateData.country = newSettings.country;
      if (newSettings.state !== undefined) profileUpdateData.state = newSettings.state;
      if (newSettings.city !== undefined) profileUpdateData.city = newSettings.city;
      
      // Add timezone if it's being updated (for now, we'll handle this separately if needed)
      // The regional settings might not have timezone, but we can add it later
      
      if (Object.keys(profileUpdateData).length > 0) {
        console.log('Syncing location data to profiles table:', profileUpdateData);
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            ...profileUpdateData,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);

        if (profileError) {
          console.error('Error updating profile location:', profileError);
          // Don't throw here, regional settings were updated successfully
        }
      }

      // Update local state with the returned data
      if (data) {
        console.log('Settings updated successfully, got new data:', data);
        setSettings(data as RegionalSettings);
        toast({
          title: 'Settings updated',
          description: 'Your regional settings have been updated successfully',
        });
      } else {
        // Fallback to manually updating local state if no data returned
        console.log('Settings updated, refreshing local state');
        setSettings({
          ...settings,
          ...updateData
        });
        toast({
          title: 'Settings updated',
          description: 'Your regional settings have been updated successfully',
        });
      }
    } catch (error: any) {
      console.error('Error updating regional settings:', error.message);
      toast({
        title: 'Error updating settings',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setUpdating(false);
    }
  };

  // Load settings on component mount
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return {
    settings,
    loading,
    updating,
    updateSettings,
    reloadSettings: loadSettings
  };
};
