/**
 * Hook: useScreeningDashboard
 * 
 * Fetches screening results, alerts, and anomaly events for the clinician dashboard.
 * Subscribes to Supabase Realtime for live alert updates.
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ScreeningAlert {
  id: string;
  userId: string;
  scanId: string | null;
  priority: string;
  alertType: string;
  message: string;
  anomalyFlag: boolean;
  populationRisk: string | null;
  daclContext: Record<string, any>;
  status: string;
  suppressed: boolean;
  createdAt: string;
}

export interface ScreeningResultRow {
  id: string;
  userId: string;
  scanId: string | null;
  confidence: number;
  populationRisk: string;
  anomalyFlag: boolean;
  anomalyDetails: Record<string, any>;
  finalPriority: string;
  finalReason: string | null;
  actionRecommendation: string | null;
  daclContext: Record<string, any>;
  createdAt: string;
}

interface DashboardStats {
  totalScreenedToday: number;
  criticalAlerts: number;
  highAlerts: number;
  mediumAlerts: number;
  avgConfidence: number;
}

interface DashboardFilters {
  priority?: string;
  anomalyOnly?: boolean;
  dateRange?: { from: Date; to: Date };
}

export function useScreeningDashboard(filters?: DashboardFilters) {
  const [alerts, setAlerts] = useState<ScreeningAlert[]>([]);
  const [results, setResults] = useState<ScreeningResultRow[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalScreenedToday: 0,
    criticalAlerts: 0,
    highAlerts: 0,
    mediumAlerts: 0,
    avgConfidence: 0,
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchAlerts = useCallback(async () => {
    try {
      let query = supabase
        .from('screening_alerts')
        .select('*')
        .eq('suppressed', false)
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters?.priority) {
        query = query.eq('priority', filters.priority);
      }
      if (filters?.anomalyOnly) {
        query = query.eq('anomaly_flag', true);
      }

      const { data, error } = await query;
      if (error) throw error;

      const mapped: ScreeningAlert[] = (data ?? []).map(d => ({
        id: d.id,
        userId: d.user_id,
        scanId: d.scan_id,
        priority: d.priority,
        alertType: d.alert_type,
        message: d.message,
        anomalyFlag: d.anomaly_flag ?? false,
        populationRisk: d.population_risk,
        daclContext: (d.dacl_context as Record<string, any>) ?? {},
        status: d.status,
        suppressed: d.suppressed ?? false,
        createdAt: d.created_at ?? '',
      }));

      setAlerts(mapped);
    } catch (e) {
      console.warn('Dashboard: Failed to fetch alerts:', e);
    }
  }, [filters?.priority, filters?.anomalyOnly]);

  const fetchResults = useCallback(async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let query = supabase
        .from('screening_results')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      const { data, error } = await query;
      if (error) throw error;

      const mapped: ScreeningResultRow[] = (data ?? []).map(d => ({
        id: d.id,
        userId: d.user_id,
        scanId: d.scan_id,
        confidence: Number(d.confidence ?? 0),
        populationRisk: d.population_risk ?? 'unknown',
        anomalyFlag: d.anomaly_flag ?? false,
        anomalyDetails: (d.anomaly_details as Record<string, any>) ?? {},
        finalPriority: d.final_priority ?? 'normal',
        finalReason: d.final_reason,
        actionRecommendation: d.action_recommendation,
        daclContext: (d.dacl_context as Record<string, any>) ?? {},
        createdAt: d.created_at ?? '',
      }));

      setResults(mapped);

      // Compute stats
      const todayResults = mapped.filter(r => new Date(r.createdAt) >= today);
      const avgConf = todayResults.length > 0
        ? todayResults.reduce((sum, r) => sum + r.confidence, 0) / todayResults.length
        : 0;

      setStats({
        totalScreenedToday: todayResults.length,
        criticalAlerts: alerts.filter(a => a.priority === 'critical').length,
        highAlerts: alerts.filter(a => a.priority === 'high').length,
        mediumAlerts: alerts.filter(a => a.priority === 'elevated').length,
        avgConfidence: avgConf,
      });
    } catch (e) {
      console.warn('Dashboard: Failed to fetch results:', e);
    }
  }, [alerts]);

  const dismissAlert = useCallback(async (alertId: string) => {
    try {
      await supabase
        .from('screening_alerts')
        .update({ status: 'dismissed', dismissed_at: new Date().toISOString() })
        .eq('id', alertId);

      setAlerts(prev => prev.filter(a => a.id !== alertId));
    } catch (e) {
      console.warn('Dashboard: Failed to dismiss alert:', e);
    }
  }, []);

  const markViewed = useCallback(async (alertId: string) => {
    try {
      await supabase
        .from('screening_alerts')
        .update({ status: 'viewed', viewed_at: new Date().toISOString() })
        .eq('id', alertId);

      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, status: 'viewed' } : a));
    } catch (e) {
      console.warn('Dashboard: Failed to mark viewed:', e);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchAlerts(), fetchResults()]);
      setLoading(false);
    };
    load();
  }, [fetchAlerts, fetchResults]);

  // Realtime subscription for new alerts
  useEffect(() => {
    const channel = supabase
      .channel('screening-alerts-realtime')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'screening_alerts',
      }, (payload) => {
        const d = payload.new as any;
        if (d.suppressed) return;

        const newAlert: ScreeningAlert = {
          id: d.id,
          userId: d.user_id,
          scanId: d.scan_id,
          priority: d.priority,
          alertType: d.alert_type,
          message: d.message,
          anomalyFlag: d.anomaly_flag ?? false,
          populationRisk: d.population_risk,
          daclContext: d.dacl_context ?? {},
          status: d.status,
          suppressed: false,
          createdAt: d.created_at ?? '',
        };

        setAlerts(prev => [newAlert, ...prev]);

        if (d.priority === 'critical' || d.priority === 'high') {
          toast({
            title: `🚨 ${d.priority.toUpperCase()} Alert`,
            description: d.message?.slice(0, 100),
            variant: 'destructive',
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [toast]);

  return {
    alerts,
    results,
    stats,
    loading,
    dismissAlert,
    markViewed,
    refetch: () => Promise.all([fetchAlerts(), fetchResults()]),
  };
}
