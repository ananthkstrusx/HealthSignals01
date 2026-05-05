
import { supabase } from '@/integrations/supabase/client';
import { offlineStorage } from './offlineStorageService';
import { offlineDataLayer, SyncQueueItem } from './offlineDataLayer';

interface SyncProgress {
  total: number;
  completed: number;
  failed: number;
  inProgress: boolean;
}

// Tables that have a corresponding Supabase table for direct insert
const SYNCABLE_TABLES = new Set(['ai_biomarker_readings']);

class SyncManager {
  private syncInProgress = false;
  private syncCallbacks: ((progress: SyncProgress) => void)[] = [];
  private maxRetries = 3;
  private autoSyncUserId: string | null = null;
  private onlineHandler: (() => void) | null = null;

  // ── Auto-sync lifecycle ─────────────────────────────────────────────

  startAutoSync(userId: string): void {
    this.stopAutoSync(); // Clean up any previous listener
    this.autoSyncUserId = userId;

    this.onlineHandler = () => {
      console.log('🌐 Online event fired — triggering auto-sync');
      // Small delay for connection to stabilize
      setTimeout(() => {
        if (navigator.onLine && this.autoSyncUserId) {
          this.syncAllOfflineData(this.autoSyncUserId);
        }
      }, 2000);
    };

    window.addEventListener('online', this.onlineHandler);
    console.log('✅ Auto-sync listener registered for user:', userId);
  }

  stopAutoSync(): void {
    if (this.onlineHandler) {
      window.removeEventListener('online', this.onlineHandler);
      this.onlineHandler = null;
    }
    this.autoSyncUserId = null;
    console.log('🛑 Auto-sync listener removed');
  }

  // ── Unified sync: scans + queue ─────────────────────────────────────

  async syncAllOfflineData(userId: string): Promise<SyncProgress> {
    if (this.syncInProgress) {
      console.log('Sync already in progress');
      return this.getCurrentProgress(userId);
    }

    this.syncInProgress = true;
    console.log('🔄 Starting full offline data sync for user:', userId);

    // 1. Sync legacy scan keys (existing logic)
    const scanProgress = await this._syncLegacyScans(userId);

    // 2. Sync queue items from offlineDataLayer
    const queueProgress = await this._syncQueueItems(userId);

    // 3. Sync subscription data
    await this.syncSubscriptionData(userId);

    // 4. Clean up synced items
    await this.clearSyncedScans(userId);
    await offlineDataLayer.cleanSyncedItems(userId);

    this.syncInProgress = false;

    const combined: SyncProgress = {
      total: scanProgress.total + queueProgress.total,
      completed: scanProgress.completed + queueProgress.completed,
      failed: scanProgress.failed + queueProgress.failed,
      inProgress: false,
    };

    console.log('✅ Full sync completed:', combined);
    this.notifyProgress(combined);
    return combined;
  }

  // Legacy single-type sync (kept for backward compat)
  async syncOfflineData(userId: string): Promise<SyncProgress> {
    return this.syncAllOfflineData(userId);
  }

  // ── Private: sync legacy scan_* keys ────────────────────────────────

  private async _syncLegacyScans(userId: string): Promise<SyncProgress> {
    const pendingScans = await this.getPendingScans(userId);
    const progress: SyncProgress = { total: pendingScans.length, completed: 0, failed: 0, inProgress: true };

    if (pendingScans.length === 0) return { ...progress, inProgress: false };

    for (const scan of pendingScans) {
      try {
        if (scan.retryCount >= this.maxRetries) {
          progress.failed++;
          continue;
        }

        const { id, userId: scanUserId, timestamp, synced, retryCount, ...scanDataToSync } = scan;
        const supabaseData = { user_id: userId, ...scanDataToSync.scanData };

        const { error } = await supabase
          .from('ai_biomarker_readings')
          .insert(supabaseData)
          .select();

        if (error) {
          console.error(`Error syncing scan ${scan.id}:`, error);
          await this.incrementRetryCount(userId, scan.id);
          progress.failed++;
        } else {
          console.log(`✅ Synced scan ${scan.id}`);
          await this.markScanAsSynced(userId, scan.id);
          progress.completed++;
        }
      } catch (error) {
        console.error(`Unexpected error syncing scan ${scan.id}:`, error);
        await this.incrementRetryCount(userId, scan.id);
        progress.failed++;
      }
    }

    return progress;
  }

  // ── Private: sync queue items from offlineDataLayer ─────────────────

  private async _syncQueueItems(userId: string): Promise<SyncProgress> {
    const items = await offlineDataLayer.getUnsyncedItems(userId);
    const progress: SyncProgress = { total: items.length, completed: 0, failed: 0, inProgress: true };

    if (items.length === 0) return { ...progress, inProgress: false };

    for (const item of items) {
      try {
        if (SYNCABLE_TABLES.has(item.targetTable)) {
          // Direct Supabase insert for known tables
          const { error } = await supabase
            .from(item.targetTable as any)
            .insert(item.data as any);

          if (error) {
            console.error(`Error syncing queue item ${item.id} to ${item.targetTable}:`, error);
            await offlineDataLayer.incrementRetry(userId, item.id);
            progress.failed++;
          } else {
            console.log(`✅ Synced queue item ${item.id} → ${item.targetTable}`);
            await offlineDataLayer.markSynced(userId, item.id);
            progress.completed++;
          }
        } else {
          // For tables without a Supabase counterpart, just mark as synced (data stays cached locally)
          console.log(`📦 Queue item ${item.id} (${item.targetTable}) — no DB table, marking locally synced`);
          await offlineDataLayer.markSynced(userId, item.id);
          progress.completed++;
        }
      } catch (error) {
        console.error(`Unexpected error syncing queue item ${item.id}:`, error);
        await offlineDataLayer.incrementRetry(userId, item.id);
        progress.failed++;
      }
    }

    return progress;
  }

  // ── Subscription sync ───────────────────────────────────────────────

  async syncSubscriptionData(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching subscription:', error);
        return false;
      }

      await offlineStorage.setItem(`subscription_${userId}`, data);
      return true;
    } catch (error) {
      console.error('Error syncing subscription data:', error);
      return false;
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────

  private async getCurrentProgress(userId: string): Promise<SyncProgress> {
    const pendingScans = await this.getPendingScans(userId);
    const queueItems = await offlineDataLayer.getUnsyncedItems(userId);
    return {
      total: pendingScans.length + queueItems.length,
      completed: 0,
      failed: 0,
      inProgress: this.syncInProgress,
    };
  }

  private notifyProgress(progress: SyncProgress) {
    this.syncCallbacks.forEach(callback => callback(progress));
  }

  onSyncProgress(callback: (progress: SyncProgress) => void) {
    this.syncCallbacks.push(callback);
    return () => {
      this.syncCallbacks = this.syncCallbacks.filter(cb => cb !== callback);
    };
  }

  isSyncInProgress(): boolean {
    return this.syncInProgress;
  }

  async getOfflineStats(userId: string) {
    const pendingScans = await this.getPendingScans(userId);
    const allScans = await this.getOfflineScans(userId);
    const queueItems = await offlineDataLayer.getUnsyncedItems(userId);

    return {
      pendingScans: pendingScans.length + queueItems.length,
      totalOfflineScans: allScans.length,
      storageUsed: 0,
      storageAvailable: 1000000,
      syncInProgress: this.syncInProgress,
    };
  }

  private async getPendingScans(userId: string): Promise<any[]> {
    const keys = Object.keys(localStorage);
    const scanKeys = keys.filter(key => key.startsWith(`enc_scan_${userId}_`) || key.startsWith(`scan_${userId}_`));
    const scans = [];
    for (const key of scanKeys) {
      const scan = await offlineStorage.getItem(key);
      if (scan && !(scan as any).synced) scans.push(scan);
    }
    return scans;
  }

  private async getOfflineScans(userId: string): Promise<any[]> {
    const keys = Object.keys(localStorage);
    const scanKeys = keys.filter(key => key.startsWith(`enc_scan_${userId}_`) || key.startsWith(`scan_${userId}_`));
    const scans = [];
    for (const key of scanKeys) {
      const scan = await offlineStorage.getItem(key);
      if (scan) scans.push(scan);
    }
    return scans;
  }

  private async incrementRetryCount(userId: string, scanId: string): Promise<void> {
    const scan = await offlineStorage.getItem(`scan_${userId}_${scanId}`);
    if (scan) {
      (scan as any).retryCount = ((scan as any).retryCount || 0) + 1;
      await offlineStorage.setItem(`scan_${userId}_${scanId}`, scan);
    }
  }

  private async markScanAsSynced(userId: string, scanId: string): Promise<void> {
    const scan = await offlineStorage.getItem(`scan_${userId}_${scanId}`);
    if (scan) {
      (scan as any).synced = true;
      await offlineStorage.setItem(`scan_${userId}_${scanId}`, scan);
    }
  }

  private async clearSyncedScans(userId: string): Promise<void> {
    const keys = Object.keys(localStorage);
    const scanKeys = keys.filter(key => key.startsWith(`enc_scan_${userId}_`) || key.startsWith(`scan_${userId}_`));
    for (const key of scanKeys) {
      const scan = await offlineStorage.getItem(key);
      if (scan && (scan as any).synced) {
        offlineStorage.removeItem(key);
      }
    }
  }
}

export const syncManager = new SyncManager();
