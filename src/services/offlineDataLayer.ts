/**
 * Offline Data Layer
 * Unified interface for all offline data operations with sync queue
 */

import { offlineStorage } from '@/services/offlineStorageService';
import { FusedState, StabilityData, InsightMoment } from '@/services/vitalfusion/localFusionEngine';

const STORES = {
  SCANS: 'offline_scans',
  FUSION_RESULTS: 'offline_fusion_results',
  STABILITY: 'offline_stability',
  INSIGHTS: 'offline_insights',
  SYNC_QUEUE: 'offline_sync_queue',
};

export interface OfflineScanResult {
  id: string;
  userId: string;
  scanDate: string;
  vitals: Record<string, unknown>;
  biomarkers: Record<string, unknown>;
  confidence: number;
  synced: boolean;
  createdAt: string;
}

export interface SyncQueueItem {
  id: string;
  userId: string;
  targetTable: string;
  data: Record<string, unknown>;
  createdAt: string;
  retryCount: number;
  synced: boolean;
}

class OfflineDataLayerClass {
  // ── Sync Queue Methods ──────────────────────────────────────────────

  async addToSyncQueue(userId: string, targetTable: string, data: Record<string, unknown>): Promise<void> {
    const key = `${STORES.SYNC_QUEUE}_${userId}`;
    const existing = await offlineStorage.getItem<SyncQueueItem[]>(key) || [];
    existing.push({
      id: crypto.randomUUID(),
      userId,
      targetTable,
      data,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      synced: false,
    });
    // Keep max 500 queue items
    await offlineStorage.setItem(key, existing.slice(-500));
  }

  async getUnsyncedItems(userId: string): Promise<SyncQueueItem[]> {
    try {
      const key = `${STORES.SYNC_QUEUE}_${userId}`;
      const items = await offlineStorage.getItem<SyncQueueItem[]>(key) || [];
      return items.filter(i => !i.synced && i.retryCount < 3);
    } catch {
      return [];
    }
  }

  async markSynced(userId: string, itemId: string): Promise<void> {
    const key = `${STORES.SYNC_QUEUE}_${userId}`;
    const items = await offlineStorage.getItem<SyncQueueItem[]>(key) || [];
    const idx = items.findIndex(i => i.id === itemId);
    if (idx !== -1) {
      items[idx].synced = true;
    }
    await offlineStorage.setItem(key, items);
  }

  async incrementRetry(userId: string, itemId: string): Promise<void> {
    const key = `${STORES.SYNC_QUEUE}_${userId}`;
    const items = await offlineStorage.getItem<SyncQueueItem[]>(key) || [];
    const idx = items.findIndex(i => i.id === itemId);
    if (idx !== -1) {
      items[idx].retryCount += 1;
    }
    await offlineStorage.setItem(key, items);
  }

  async cleanSyncedItems(userId: string): Promise<void> {
    const key = `${STORES.SYNC_QUEUE}_${userId}`;
    const items = await offlineStorage.getItem<SyncQueueItem[]>(key) || [];
    const remaining = items.filter(i => !i.synced);
    await offlineStorage.setItem(key, remaining);
  }

  // ── Data Save Methods (now also queue for sync) ─────────────────────

  async saveScanResult(userId: string, result: OfflineScanResult): Promise<void> {
    const key = `${STORES.SCANS}_${userId}`;
    const existing = await offlineStorage.getItem<OfflineScanResult[]>(key) || [];
    const enriched = { ...result, id: result.id || crypto.randomUUID(), createdAt: new Date().toISOString(), synced: false };
    existing.push(enriched);
    await offlineStorage.setItem(key, existing.slice(-100));

    // Also queue for DB sync
    await this.addToSyncQueue(userId, 'ai_biomarker_readings', {
      user_id: userId,
      ...enriched.vitals,
      ...enriched.biomarkers,
      confidence_score: enriched.confidence,
      scan_date: enriched.scanDate,
    });
  }

  async saveFusionResult(userId: string, fusedState: FusedState): Promise<void> {
    const key = `${STORES.FUSION_RESULTS}_${userId}`;
    const existing = await offlineStorage.getItem<unknown[]>(key) || [];
    const record = { id: crypto.randomUUID(), fusedState, createdAt: new Date().toISOString(), synced: false };
    existing.push(record);
    await offlineStorage.setItem(key, existing.slice(-100));

    // Queue for sync (stored as JSON in a generic log — no dedicated table yet)
    await this.addToSyncQueue(userId, 'offline_fusion_log', {
      user_id: userId,
      fused_state: fusedState as unknown as Record<string, unknown>,
      created_at: record.createdAt,
    });
  }

  async saveStabilityIndex(userId: string, stability: StabilityData): Promise<void> {
    const key = `${STORES.STABILITY}_${userId}`;
    const existing = await offlineStorage.getItem<unknown[]>(key) || [];
    const record = { id: crypto.randomUUID(), ...stability, createdAt: new Date().toISOString(), synced: false };
    existing.push(record);
    await offlineStorage.setItem(key, existing.slice(-100));

    await this.addToSyncQueue(userId, 'offline_stability_log', {
      user_id: userId,
      ...(stability as unknown as Record<string, unknown>),
      created_at: record.createdAt,
    });
  }

  async saveInsights(userId: string, insights: InsightMoment[]): Promise<void> {
    const key = `${STORES.INSIGHTS}_${userId}`;
    const existing = await offlineStorage.getItem<unknown[]>(key) || [];
    for (const insight of insights) {
      const record = { id: crypto.randomUUID(), ...insight, createdAt: new Date().toISOString(), synced: false };
      existing.push(record);

      await this.addToSyncQueue(userId, 'offline_insights_log', {
        user_id: userId,
        ...(insight as unknown as Record<string, unknown>),
        created_at: record.createdAt,
      });
    }
    await offlineStorage.setItem(key, existing.slice(-200));
  }

  // ── Query Methods ───────────────────────────────────────────────────

  async getRecentScans(userId: string, limit = 20): Promise<OfflineScanResult[]> {
    try {
      const key = `${STORES.SCANS}_${userId}`;
      const data = await offlineStorage.getItem<OfflineScanResult[]>(key) || [];
      return data.slice(-limit);
    } catch { return []; }
  }

  async getStabilityHistory(userId: string, limit = 50): Promise<StabilityData[]> {
    try {
      const key = `${STORES.STABILITY}_${userId}`;
      const data = await offlineStorage.getItem<StabilityData[]>(key) || [];
      return data.slice(-limit);
    } catch { return []; }
  }

  async getActiveAlerts(userId: string): Promise<InsightMoment[]> {
    try {
      const key = `${STORES.INSIGHTS}_${userId}`;
      const data = await offlineStorage.getItem<(InsightMoment & { createdAt: string })[]>(key) || [];
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      return data.filter(i => i.createdAt > cutoff && (i.severity === 'warning' || i.severity === 'critical'));
    } catch { return []; }
  }

  async clearUserData(userId: string): Promise<void> {
    for (const store of Object.values(STORES)) {
      offlineStorage.removeItem(`${store}_${userId}`);
    }
  }
}

export const offlineDataLayer = new OfflineDataLayerClass();
