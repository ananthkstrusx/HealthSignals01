/**
 * AcuVital One ↔ Twinsphere Integration Hook
 * 
 * Provides React state management for:
 * - Consent status
 * - Data sync pipeline
 * - Insights retrieval
 * - Audit visibility
 */

import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import {
  getTwinsphereConsent,
  grantTwinsphereConsent,
  revokeTwinsphereConsent,
  deleteTwinsphereData,
  syncToTwinsphere,
  getLatestInsights,
  getLongitudinalState,
  validatePayloadForSync,
  type TwinsphereConsent,
  type TwinsphereInsight,
  type LongitudinalState,
  type ParameterData,
} from '@/services/acuvital/twinsphereIntegration';
import {
  getPatientAuditSummaries,
  getAuditStatistics,
  type PatientAuditSummary,
  type AuditStatistics,
} from '@/services/acuvital/twinsphereAudit';

// =====================================================
// CONSENT HOOK
// =====================================================

export function useTwinsphereConsent(userId: string | undefined) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: consent, isLoading, refetch } = useQuery({
    queryKey: ['twinsphere-consent', userId],
    queryFn: async () => {
      if (!userId) return null;
      return getTwinsphereConsent(userId);
    },
    enabled: !!userId,
  });
  
  const grantMutation = useMutation({
    mutationFn: async (options: {
      categories: string[];
      allowLongitudinalLearning: boolean;
      allowModeledInsights: boolean;
      allowAiInterpretation: boolean;
      expiresAt?: string;
    }) => {
      if (!userId) throw new Error('User ID required');
      return grantTwinsphereConsent(userId, options);
    },
    onSuccess: () => {
      toast({
        title: 'Digital Twin Enabled',
        description: 'Your Twinsphere Digital Twin is now active.',
      });
      queryClient.invalidateQueries({ queryKey: ['twinsphere-consent', userId] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Enable',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const revokeMutation = useMutation({
    mutationFn: async (reason: string) => {
      if (!userId) throw new Error('User ID required');
      return revokeTwinsphereConsent(userId, reason);
    },
    onSuccess: () => {
      toast({
        title: 'Digital Twin Disabled',
        description: 'Data sync to Twinsphere has been stopped.',
      });
      queryClient.invalidateQueries({ queryKey: ['twinsphere-consent', userId] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Disable',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('User ID required');
      return deleteTwinsphereData(userId);
    },
    onSuccess: () => {
      toast({
        title: 'Digital Twin Deleted',
        description: 'All Twinsphere data has been permanently removed.',
      });
      queryClient.invalidateQueries({ queryKey: ['twinsphere-consent', userId] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Delete',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  return {
    consent,
    isLoading,
    isEnabled: consent?.isEnabled ?? false,
    refetch,
    grant: grantMutation.mutate,
    revoke: revokeMutation.mutate,
    delete: deleteMutation.mutate,
    isGranting: grantMutation.isPending,
    isRevoking: revokeMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

// =====================================================
// DATA SYNC HOOK
// =====================================================

export function useTwinsphereSync(userId: string | undefined) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [lastSyncResult, setLastSyncResult] = useState<{
    success: boolean;
    payloadId?: string;
    error?: string;
    timestamp: string;
  } | null>(null);
  
  const syncMutation = useMutation({
    mutationFn: async (parameters: ParameterData[]) => {
      if (!userId) throw new Error('User ID required');
      return syncToTwinsphere(userId, parameters);
    },
    onSuccess: (result) => {
      setLastSyncResult({
        ...result,
        timestamp: new Date().toISOString(),
      });
      if (result.success) {
        toast({
          title: 'Synced to Digital Twin',
          description: 'Calibrated data sent to Twinsphere.',
        });
        queryClient.invalidateQueries({ queryKey: ['twinsphere-insights', userId] });
      } else {
        toast({
          title: 'Sync Issue',
          description: result.error,
          variant: 'destructive',
        });
      }
    },
    onError: (error: any) => {
      setLastSyncResult({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
      toast({
        title: 'Sync Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const validateParameters = useCallback(async (parameters: ParameterData[]) => {
    if (!userId) return { validParameters: [], excludedParameters: [], validationErrors: ['No user'] };
    return validatePayloadForSync(userId, parameters);
  }, [userId]);
  
  return {
    sync: syncMutation.mutate,
    isSyncing: syncMutation.isPending,
    lastSyncResult,
    validateParameters,
  };
}

// =====================================================
// INSIGHTS HOOK
// =====================================================

export function useTwinsphereInsights(
  userId: string | undefined,
  role: 'patient' | 'physician' = 'patient'
) {
  const { data: insights, isLoading, refetch } = useQuery({
    queryKey: ['twinsphere-insights', userId, role],
    queryFn: async () => {
      if (!userId) return [];
      return getLatestInsights(userId, role);
    },
    enabled: !!userId,
    refetchInterval: 60000, // Refresh every minute
  });
  
  return {
    insights: insights || [],
    isLoading,
    refetch,
    hasInsights: (insights?.length ?? 0) > 0,
  };
}

// =====================================================
// LONGITUDINAL STATE HOOK
// =====================================================

export function useLongitudinalState(userId: string | undefined) {
  const { data: state, isLoading, refetch } = useQuery({
    queryKey: ['twinsphere-longitudinal', userId],
    queryFn: async () => {
      if (!userId) return null;
      return getLongitudinalState(userId);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  
  return {
    state,
    isLoading,
    refetch,
    hasLongitudinalData: state !== null,
    maturityLevel: state?.baselineMaturity ?? 0,
  };
}

// =====================================================
// AUDIT HOOK
// =====================================================

export function useTwinsphereAudit(userId: string | undefined) {
  const { data: summaries, isLoading: loadingSummaries } = useQuery({
    queryKey: ['twinsphere-audit-summaries', userId],
    queryFn: async () => {
      if (!userId) return [];
      return getPatientAuditSummaries(userId);
    },
    enabled: !!userId,
  });
  
  const { data: statistics, isLoading: loadingStats } = useQuery({
    queryKey: ['twinsphere-audit-stats', userId],
    queryFn: async () => {
      if (!userId) return null;
      return getAuditStatistics(userId);
    },
    enabled: !!userId,
  });
  
  return {
    summaries: summaries || [],
    statistics,
    isLoading: loadingSummaries || loadingStats,
  };
}

// =====================================================
// COMBINED INTEGRATION HOOK
// =====================================================

export function useTwinsphereIntegration(userId: string | undefined) {
  const consent = useTwinsphereConsent(userId);
  const sync = useTwinsphereSync(userId);
  const insights = useTwinsphereInsights(userId);
  const longitudinal = useLongitudinalState(userId);
  const audit = useTwinsphereAudit(userId);
  
  const isReady = consent.consent?.isEnabled && !consent.isLoading;
  const isActive = isReady && (audit.statistics?.totalEvents ?? 0) > 0;
  
  return {
    // Status
    isReady,
    isActive,
    isLoading: consent.isLoading,
    
    // Consent
    consent: consent.consent,
    isEnabled: consent.isEnabled,
    enableTwin: consent.grant,
    disableTwin: consent.revoke,
    deleteTwin: consent.delete,
    
    // Sync
    syncData: sync.sync,
    isSyncing: sync.isSyncing,
    lastSync: sync.lastSyncResult,
    
    // Insights
    insights: insights.insights,
    hasInsights: insights.hasInsights,
    
    // Longitudinal
    longitudinalState: longitudinal.state,
    maturityLevel: longitudinal.maturityLevel,
    
    // Audit
    auditSummaries: audit.summaries,
    auditStats: audit.statistics,
  };
}
