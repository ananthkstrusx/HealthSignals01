
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useConnectionStatus } from './useConnectionStatus';
import { offlineStorage } from '@/services/offlineStorageService';
import { syncManager } from '@/services/syncManager';
import { useToast } from '@/hooks/use-toast';

interface OfflineConfig {
  enabled: boolean;
  maxOfflineScans: number;
  autoSync: boolean;
  subscriptionRequired: boolean;
}

interface OfflineStats {
  pendingScans: number;
  totalOfflineScans: number;
  storageUsed: number;
  storageAvailable: number;
  syncInProgress: boolean;
}

export const useOfflineBiomarkers = () => {
  const { user } = useAuth();
  const connectionStatus = useConnectionStatus();
  const { toast } = useToast();
  
  const [offlineConfig, setOfflineConfig] = useState<OfflineConfig>({
    enabled: true,
    maxOfflineScans: 50,
    autoSync: true,
    subscriptionRequired: false,
  });
  
  const [offlineStats, setOfflineStats] = useState<OfflineStats>({
    pendingScans: 0,
    totalOfflineScans: 0,
    storageUsed: 0,
    storageAvailable: 0,
    syncInProgress: false,
  });

  const [lastSyncAttempt, setLastSyncAttempt] = useState<Date | null>(null);

  // Update config based on subscription
  useEffect(() => {
    const updateConfigForSubscription = async () => {
      if (!user?.id) return;

      try {
        // Check cached subscription first
        const cachedSubscription = await offlineStorage.getItem(`subscription_${user.id}`);
        
        if (cachedSubscription) {
          const isPremium = (cachedSubscription as any)?.status === 'active';
          setOfflineConfig(prev => ({
            ...prev,
            maxOfflineScans: isPremium ? 100 : 25,
            subscriptionRequired: false, // Allow offline for cached subscriptions
          }));
          
          await offlineStorage.setItem(`config_${user.id}`, {
            maxOfflineScans: isPremium ? 100 : 25,
          });
        } else {
          // No cached subscription - limit offline functionality
          setOfflineConfig(prev => ({
            ...prev,
            maxOfflineScans: 10,
            subscriptionRequired: true,
          }));
        }
      } catch (error) {
        console.error('Error updating offline config:', error);
      }
    };

    updateConfigForSubscription();
  }, [user?.id]);

  // Update stats periodically
  useEffect(() => {
    const updateStats = async () => {
      if (!user?.id) return;

      try {
        const stats = await syncManager.getOfflineStats(user.id);
        setOfflineStats(stats);
      } catch (error) {
        console.error('Error updating offline stats:', error);
      }
    };

    updateStats();
    const interval = setInterval(updateStats, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, [user?.id]);

  // Auto-sync lifecycle: register online event listener
  useEffect(() => {
    if (!user?.id || !offlineConfig.autoSync) return;
    syncManager.startAutoSync(user.id);
    return () => {
      syncManager.stopAutoSync();
    };
  }, [user?.id, offlineConfig.autoSync]);

  const saveOfflineScan = useCallback(async (scanData: any): Promise<string | null> => {
    if (!user?.id) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to save offline scans',
        variant: 'destructive',
      });
      return null;
    }

    if (!offlineConfig.enabled) {
      toast({
        title: 'Offline Mode Disabled',
        description: 'Offline scanning is not enabled',
        variant: 'destructive',
      });
      return null;
    }

    try {
      // Check if we have space for more offline scans
      if (offlineStats.totalOfflineScans >= offlineConfig.maxOfflineScans) {
        toast({
          title: 'Storage Limit Reached',
          description: `Maximum ${offlineConfig.maxOfflineScans} offline scans allowed. Please sync existing scans.`,
          variant: 'destructive',
        });
        return null;
      }

      const scanId = crypto.randomUUID();
      await offlineStorage.setItem(`scan_${user.id}_${scanId}`, {
        id: scanId,
        userId: user.id,
        scanData,
        timestamp: new Date().toISOString(),
        synced: false,
        retryCount: 0
      });
      
      toast({
        title: 'Scan Saved Offline',
        description: 'Your scan has been saved locally and will sync when online',
      });

      return scanId;
    } catch (error) {
      console.error('Error saving offline scan:', error);
      toast({
        title: 'Save Failed',
        description: 'Failed to save scan offline',
        variant: 'destructive',
      });
      return null;
    }
  }, [user?.id, offlineConfig, offlineStats.totalOfflineScans, toast]);

  const handleSync = useCallback(async (): Promise<boolean> => {
    if (!user?.id) return false;
    if (!connectionStatus.isOnline) {
      toast({
        title: 'No Internet Connection',
        description: 'Please check your internet connection and try again',
        variant: 'destructive',
      });
      return false;
    }

    setLastSyncAttempt(new Date());

    try {
      toast({
        title: 'Syncing Data',
        description: 'Uploading offline scans...',
      });

      const progress = await syncManager.syncAllOfflineData(user.id);
      
      if (progress.completed > 0) {
        toast({
          title: 'Sync Completed',
          description: `Successfully synced ${progress.completed} item${progress.completed > 1 ? 's' : ''} (scans, vitals, insights)`,
        });
      }

      if (progress.failed > 0) {
        toast({
          title: 'Partial Sync',
          description: `${progress.failed} item${progress.failed > 1 ? 's' : ''} failed to sync and will be retried`,
          variant: 'destructive',
        });
      }

      return progress.failed === 0;
    } catch (error) {
      console.error('Sync error:', error);
      toast({
        title: 'Sync Failed',
        description: 'Failed to sync offline data',
        variant: 'destructive',
      });
      return false;
    }
  }, [user?.id, connectionStatus.isOnline, toast]);

  const clearOfflineData = useCallback(async (): Promise<void> => {
    if (!user?.id) return;

    try {
      // Clear all offline data for this user
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.includes(`_${user.id}_`) || key.includes(`${user.id}`)) {
          offlineStorage.removeItem(key);
        }
      });
      toast({
        title: 'Offline Data Cleared',
        description: 'All offline data has been removed',
      });
    } catch (error) {
      console.error('Error clearing offline data:', error);
      toast({
        title: 'Clear Failed',
        description: 'Failed to clear offline data',
        variant: 'destructive',
      });
    }
  }, [user?.id, toast]);

  return {
    // Status
    isOnline: connectionStatus.isOnline,
    isOfflineEnabled: offlineConfig.enabled,
    offlineStats,
    connectionStatus,
    
    // Configuration
    offlineConfig,
    
    // Actions
    saveOfflineScan,
    handleSync,
    clearOfflineData,
    
    // Sync status
    syncInProgress: offlineStats.syncInProgress,
    lastSyncAttempt,
  };
};
