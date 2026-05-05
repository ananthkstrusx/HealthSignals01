
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserEMRIntegration, EMRConnectionResult, EMRProviderType } from '@/types/emr';

export const useEMRConnection = (
  emrIntegrations: UserEMRIntegration[],
  setEMRIntegrations: React.Dispatch<React.SetStateAction<UserEMRIntegration[]>>
) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Connect to an EMR system
  const connectEMR = async (
    providerName: string, 
    providerType: EMRProviderType,
    apiSettings: Record<string, any>,
    credentials: Record<string, any>
  ): Promise<EMRConnectionResult> => {
    if (!user) return { success: false, message: 'No user authenticated' };
    
    setLoading(true);
    try {
      // Check if integration already exists
      const existingIntegration = emrIntegrations.find(
        integration => integration.provider_type === providerType
      );
      
      if (existingIntegration) {
        // Update existing integration
        const { data, error } = await supabase
          .from('emr_integrations')
          .update({
            is_connected: true,
            api_settings: apiSettings,
            credentials: credentials,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingIntegration.id)
          .select('*')
          .single();
          
        if (error) throw error;
        
        // Cast and update state
        const typedData = {
          ...data,
          provider_type: data.provider_type as EMRProviderType
        } as UserEMRIntegration;
        
        // Update state
        setEMRIntegrations(prev => 
          prev.map(integration => 
            integration.id === existingIntegration.id ? typedData : integration
          )
        );
        
        return { 
          success: true, 
          message: `${providerName} integration updated successfully`,
          data
        };
      } else {
        // Create new integration
        const { data, error } = await supabase
          .from('emr_integrations')
          .insert({
            user_id: user.id,
            provider_name: providerName,
            provider_type: providerType,
            is_connected: true,
            api_settings: apiSettings,
            credentials: credentials
          })
          .select('*')
          .single();
          
        if (error) throw error;
        
        // Cast and update state
        const typedData = {
          ...data,
          provider_type: data.provider_type as EMRProviderType
        } as UserEMRIntegration;
        
        // Update state
        setEMRIntegrations(prev => [...prev, typedData]);
        
        return { 
          success: true, 
          message: `${providerName} integration connected successfully`,
          data
        };
      }
    } catch (error: any) {
      console.error('Error connecting to EMR:', error);
      return { 
        success: false, 
        message: `Failed to connect to ${providerName}: ${error.message}`
      };
    } finally {
      setLoading(false);
    }
  };

  // Disconnect from an EMR system
  const disconnectEMR = async (integrationId: string): Promise<EMRConnectionResult> => {
    if (!user) return { success: false, message: 'No user authenticated' };
    
    setLoading(true);
    try {
      const integration = emrIntegrations.find(i => i.id === integrationId);
      if (!integration) {
        return { success: false, message: 'Integration not found' };
      }
      
      const { error } = await supabase
        .from('emr_integrations')
        .update({
          is_connected: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', integrationId);
        
      if (error) throw error;
      
      // Update state
      setEMRIntegrations(prev => 
        prev.map(i => 
          i.id === integrationId ? { ...i, is_connected: false } : i
        )
      );
      
      return { 
        success: true, 
        message: `${integration.provider_name} disconnected successfully`
      };
    } catch (error: any) {
      console.error('Error disconnecting EMR:', error);
      return { 
        success: false, 
        message: `Failed to disconnect: ${error.message}`
      };
    } finally {
      setLoading(false);
    }
  };

  // Delete an EMR integration
  const deleteEMRIntegration = async (integrationId: string): Promise<EMRConnectionResult> => {
    if (!user) return { success: false, message: 'No user authenticated' };
    
    setLoading(true);
    try {
      const integration = emrIntegrations.find(i => i.id === integrationId);
      if (!integration) {
        return { success: false, message: 'Integration not found' };
      }
      
      const { error } = await supabase
        .from('emr_integrations')
        .delete()
        .eq('id', integrationId);
        
      if (error) throw error;
      
      // Update state
      setEMRIntegrations(prev => prev.filter(i => i.id !== integrationId));
      
      return { 
        success: true, 
        message: `${integration.provider_name} integration removed successfully`
      };
    } catch (error: any) {
      console.error('Error deleting EMR integration:', error);
      return { 
        success: false, 
        message: `Failed to delete integration: ${error.message}`
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    connectEMR,
    disconnectEMR,
    deleteEMRIntegration
  };
};
