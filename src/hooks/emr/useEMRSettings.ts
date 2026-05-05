
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserEMRIntegration, EMRConnectionResult, EMRProviderType } from '@/types/emr';

export const useEMRSettings = (
  emrIntegrations: UserEMRIntegration[],
  setEMRIntegrations: React.Dispatch<React.SetStateAction<UserEMRIntegration[]>>
) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Update EMR integration settings
  const updateEMRSettings = async (
    integrationId: string,
    apiSettings: Record<string, any>,
    credentials?: Record<string, any>
  ): Promise<EMRConnectionResult> => {
    if (!user) return { success: false, message: 'No user authenticated' };
    
    setLoading(true);
    try {
      const integration = emrIntegrations.find(i => i.id === integrationId);
      if (!integration) {
        return { success: false, message: 'Integration not found' };
      }
      
      const updateData: any = {
        api_settings: apiSettings,
        updated_at: new Date().toISOString()
      };
      
      if (credentials) {
        updateData.credentials = credentials;
      }
      
      const { data, error } = await supabase
        .from('emr_integrations')
        .update(updateData)
        .eq('id', integrationId)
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
        prev.map(i => i.id === integrationId ? typedData : i)
      );
      
      return { 
        success: true, 
        message: `${integration.provider_name} settings updated successfully`
      };
    } catch (error: any) {
      console.error('Error updating EMR settings:', error);
      return { 
        success: false, 
        message: `Failed to update settings: ${error.message}`
      };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    updateEMRSettings
  };
};
