
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserEMRIntegration } from '@/types/emr';
import { useEMRFetch } from './useEMRFetch';
import { useEMRConnection } from './useEMRConnection';
import { useEMRSync } from './useEMRSync';
import { useEMRSettings } from './useEMRSettings';

export const useEMRIntegrations = () => {
  const { user } = useAuth();
  const [emrIntegrations, setEMRIntegrations] = useState<UserEMRIntegration[]>([]);
  
  const { loading: fetchLoading, fetchEMRIntegrations } = useEMRFetch(setEMRIntegrations);
  
  const { 
    loading: connectionLoading,
    connectEMR,
    disconnectEMR,
    deleteEMRIntegration
  } = useEMRConnection(emrIntegrations, setEMRIntegrations);
  
  const {
    syncing,
    syncEMRData
  } = useEMRSync(emrIntegrations, setEMRIntegrations);
  
  const {
    loading: settingsLoading,
    updateEMRSettings
  } = useEMRSettings(emrIntegrations, setEMRIntegrations);
  
  // Load EMR integrations on component mount or user change
  useEffect(() => {
    if (user) {
      fetchEMRIntegrations();
    }
  }, [user]);

  // Combine loading states
  const loading = fetchLoading || connectionLoading || settingsLoading;

  return {
    loading,
    syncing,
    emrIntegrations,
    connectEMR,
    disconnectEMR,
    deleteEMRIntegration,
    syncEMRData,
    updateEMRSettings,
    refreshIntegrations: fetchEMRIntegrations
  };
};
