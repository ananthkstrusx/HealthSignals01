
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { UserEMRIntegration, EMRConnectionResult } from '@/types/emr';

export const useEMRSync = (
  emrIntegrations: UserEMRIntegration[],
  setEMRIntegrations: React.Dispatch<React.SetStateAction<UserEMRIntegration[]>>
) => {
  const { user } = useAuth();
  const [syncing, setSyncing] = useState(false);

  // Sync data with an EMR system
  const syncEMRData = async (integrationId: string): Promise<EMRConnectionResult> => {
    if (!user) return { success: false, message: 'No user authenticated' };
    
    setSyncing(true);
    try {
      const integration = emrIntegrations.find(i => i.id === integrationId);
      if (!integration) {
        return { success: false, message: 'Integration not found' };
      }
      
      // In a real app, you would make API calls to the EMR system here
      // This is a placeholder for demonstration purposes
      
      // Update last sync time
      const { error } = await supabase
        .from('emr_integrations')
        .update({
          last_sync_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', integrationId);
        
      if (error) throw error;
      
      // Update state
      setEMRIntegrations(prev => 
        prev.map(i => 
          i.id === integrationId 
            ? { ...i, last_sync_at: new Date().toISOString() } 
            : i
        )
      );
      
      return { 
        success: true, 
        message: `Data synchronized with ${integration.provider_name}`
      };
    } catch (error: any) {
      console.error('Error syncing with EMR:', error);
      return { 
        success: false, 
        message: `Failed to sync data: ${error.message}`
      };
    } finally {
      setSyncing(false);
    }
  };

  return {
    syncing,
    syncEMRData
  };
};
