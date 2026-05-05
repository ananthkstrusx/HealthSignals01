/**
 * useUnifiedAnchors Hook
 * 
 * Provides access to unified calibration anchors for AcuVital One.
 * Auto-reconciles if data is stale (>24h).
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWithTimeout } from '@/utils/fetchWithTimeout';
import {
  UnifiedAnchor,
  fetchUnifiedAnchors,
  reconcileUnifiedAnchors,
  isReconciliationNeeded,
  getAnchorForMetric,
  formatSourceType,
  formatSourceDate,
} from '@/services/acuvital/unifiedAnchorReconciler';

interface UseUnifiedAnchorsReturn {
  // Data
  anchors: UnifiedAnchor[];
  anchorsMap: Map<string, UnifiedAnchor>;
  
  // Accessors
  getAnchor: (metricType: string) => UnifiedAnchor | null;
  hasAnchor: (metricType: string) => boolean;
  
  // State
  isLoading: boolean;
  isReconciling: boolean;
  lastReconciled: Date | null;
  error: string | null;
  
  // Actions
  reconcile: () => Promise<void>;
  refresh: () => Promise<void>;
  
  // Utilities
  formatSource: (anchor: UnifiedAnchor) => string;
  formatDate: (anchor: UnifiedAnchor) => string;
}

export function useUnifiedAnchors(): UseUnifiedAnchorsReturn {
  const { user } = useAuth();
  const [anchors, setAnchors] = useState<UnifiedAnchor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isReconciling, setIsReconciling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastReconciled, setLastReconciled] = useState<Date | null>(null);

  // Create Map for O(1) lookups
  const anchorsMap = useMemo(() => {
    const map = new Map<string, UnifiedAnchor>();
    anchors.forEach(a => map.set(a.metricType, a));
    return map;
  }, [anchors]);

  // Fetch anchors from database
  const fetchAnchors = useCallback(async () => {
    if (!user?.id) {
      setAnchors([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const data = await fetchWithTimeout(fetchUnifiedAnchors(user.id), 5000, [] as UnifiedAnchor[]);
      setAnchors(data);
      
      if (data.length > 0) {
        const maxReconciled = Math.max(...data.map(a => a.lastReconciledAt.getTime()));
        setLastReconciled(new Date(maxReconciled));
      }
      
      // Auto-reconcile if stale
      if (isReconciliationNeeded(data)) {
        console.log('[useUnifiedAnchors] Data is stale, triggering reconciliation');
        await performReconciliation();
      }
    } catch (err) {
      console.error('[useUnifiedAnchors] Error fetching anchors:', err);
      setError('Failed to load calibration data');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // Perform reconciliation
  const performReconciliation = useCallback(async () => {
    if (!user?.id || isReconciling) return;

    try {
      setIsReconciling(true);
      setError(null);
      
      const reconciled = await reconcileUnifiedAnchors(user.id);
      setAnchors(reconciled);
      setLastReconciled(new Date());
      
      console.log('[useUnifiedAnchors] Reconciliation complete:', reconciled.length, 'anchors');
    } catch (err) {
      console.error('[useUnifiedAnchors] Reconciliation failed:', err);
      setError('Failed to sync calibration data');
    } finally {
      setIsReconciling(false);
    }
  }, [user?.id, isReconciling]);

  // Initial fetch on mount
  useEffect(() => {
    fetchAnchors();
  }, [fetchAnchors]);

  // Listen for calibration update events and auto-refresh
  useEffect(() => {
    const handleCalibrationUpdate = (event: CustomEvent) => {
      console.log('[useUnifiedAnchors] Calibration update detected:', event.detail);
      // Trigger reconciliation to pull latest data from all sources
      performReconciliation();
    };

    window.addEventListener('acuvital-calibration-updated', handleCalibrationUpdate as EventListener);
    
    return () => {
      window.removeEventListener('acuvital-calibration-updated', handleCalibrationUpdate as EventListener);
    };
  }, [performReconciliation]);

  // Get anchor for specific metric
  const getAnchor = useCallback((metricType: string): UnifiedAnchor | null => {
    return anchorsMap.get(metricType) || null;
  }, [anchorsMap]);

  // Check if anchor exists
  const hasAnchor = useCallback((metricType: string): boolean => {
    return anchorsMap.has(metricType);
  }, [anchorsMap]);

  // Format source for display
  const formatSource = useCallback((anchor: UnifiedAnchor): string => {
    return formatSourceType(anchor.sourceType);
  }, []);

  // Format date for display
  const formatDate = useCallback((anchor: UnifiedAnchor): string => {
    return formatSourceDate(anchor.sourceDate);
  }, []);

  return {
    anchors,
    anchorsMap,
    getAnchor,
    hasAnchor,
    isLoading,
    isReconciling,
    lastReconciled,
    error,
    reconcile: performReconciliation,
    refresh: fetchAnchors,
    formatSource,
    formatDate,
  };
}

export default useUnifiedAnchors;
