import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { CloudSyncLog } from '@/types/multiScan';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

export const useCloudSync = () => {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');
  const [syncLogs, setSyncLogs] = useState<CloudSyncLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchSyncLogs = useCallback(async (participantScanId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('cloud_sync_logs')
        .select('*')
        .eq('participant_scan_id', participantScanId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSyncLogs((data || []) as CloudSyncLog[]);
    } catch (error) {
      console.error('Error fetching sync logs:', error);
      toast({
        title: 'Error Loading Sync Logs',
        description: 'Failed to load synchronization history',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const syncToCloud = useCallback(async (
    participantScanId: string,
    scanData: any,
    destination: 'supabase_storage' | 'external_api' | 'both'
  ) => {
    if (!isSuperUser) {
      toast({
        title: 'Access Denied',
        description: 'Only super users can perform cloud sync',
        variant: 'destructive'
      });
      return;
    }
    
    setIsLoading(true);
    try {
      // Step 1: Create JSON export
      const exportData = {
        scan_id: scanData.scan_id,
        participant_profile_id: scanData.participant?.profile_id,
        scan_date: scanData.scan_date,
        vitals: scanData.ai_biomarker_readings?.vitals,
        biomarkers: scanData.ai_biomarker_readings?.biomarkers,
        risk_scores: scanData.ai_biomarker_readings?.risk_scores,
        research_biomarkers: scanData.ai_biomarker_readings?.research_biomarkers,
        confidence_score: scanData.ai_biomarker_readings?.confidence_score,
        exported_at: new Date().toISOString()
      };

      let storageUrl: string | undefined;
      let externalResponse: string | undefined;

      // Step 2: Sync to Supabase Storage (if requested)
      if (destination === 'supabase_storage' || destination === 'both') {
        const fileName = `${scanData.scan_id}_${Date.now()}.json`;
        const filePath = `scans/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('participant-scan-exports')
          .upload(filePath, JSON.stringify(exportData, null, 2), {
            contentType: 'application/json'
          });

        if (uploadError) throw uploadError;

        const { data: signedUrlData, error: urlError } = await supabase.storage
          .from('participant-scan-exports')
          .createSignedUrl(filePath, 3600); // 1 hour expiry for HIPAA/PDPA compliance

        storageUrl = signedUrlData?.signedUrl || null;
        if (urlError) console.error('Error creating signed URL for scan export:', urlError);
      }

      // Step 3: Sync to External API (if requested)
      if (destination === 'external_api' || destination === 'both') {
        const { data: funcData, error: funcError } = await supabase.functions.invoke(
          'cloud-sync-external',
          {
            body: {
              scan_data: exportData,
              scan_id: scanData.scan_id
            }
          }
        );

        if (funcError) throw funcError;
        externalResponse = JSON.stringify(funcData);
      }

      // Step 4: Log sync operation
      const { error: logError } = await supabase
        .from('cloud_sync_logs')
        .insert({
          participant_scan_id: participantScanId,
          sync_destination: destination,
          storage_bucket: destination !== 'external_api' ? 'participant-scan-exports' : undefined,
          storage_path: storageUrl ? storageUrl.split('/').pop() : undefined,
          storage_url: storageUrl,
          storage_sync_status: storageUrl ? 'success' : undefined,
          storage_synced_at: storageUrl ? new Date().toISOString() : undefined,
          external_api_response: externalResponse,
          external_sync_status: externalResponse ? 'success' : undefined,
          external_synced_at: externalResponse ? new Date().toISOString() : undefined,
          sync_version: 1,
          data_snapshot: exportData
        });

      if (logError) throw logError;

      toast({
        title: 'Cloud Sync Successful',
        description: `Data synced to ${destination.replace('_', ' ')}`,
      });

      return true;
    } catch (error) {
      console.error('Error syncing to cloud:', error);
      toast({
        title: 'Cloud Sync Failed',
        description: error.message || 'Failed to sync data',
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const retrySyncUpload = useCallback(async (syncLogId: string) => {
    setIsLoading(true);
    try {
      // First get current retry count
      const { data: currentLog } = await supabase
        .from('cloud_sync_logs')
        .select('retry_count')
        .eq('id', syncLogId)
        .single();
      
      const { error } = await supabase
        .from('cloud_sync_logs')
        .update({
          retry_count: (currentLog?.retry_count || 0) + 1,
          storage_sync_status: 'pending',
          external_sync_status: 'pending'
        })
        .eq('id', syncLogId);

      if (error) throw error;

      toast({
        title: 'Retry Initiated',
        description: 'Sync retry has been scheduled',
      });
    } catch (error) {
      console.error('Error retrying sync:', error);
      toast({
        title: 'Retry Failed',
        description: 'Failed to schedule sync retry',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  return {
    syncLogs,
    isLoading,
    fetchSyncLogs,
    syncToCloud,
    retrySyncUpload
  };
};
