/**
 * Real-time monitoring hook using Supabase Realtime
 * Subscribes to device observations, alerts, and stability index updates
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';
import { RealtimeChannel } from '@supabase/supabase-js';

export interface RealtimeObservation {
  id: string;
  patient_id: string;
  device_id: string;
  parameter_code: string;
  value: string;
  unit: string;
  observation_time: string;
  quality_score: number;
}

export interface RealtimeAlert {
  id: string;
  patient_id: string;
  alert_type: string;
  severity: string;
  message: string;
  status: string;
  created_at: string;
}

export interface RealtimeStabilityIndex {
  id: string;
  patient_id: string;
  stability_score: number;
  risk_level: string;
  trend_direction: string;
  calculated_at: string;
}

export interface UseMonitoringRealtimeOptions {
  patientId?: string;
  admissionId?: string;
  onObservation?: (observation: RealtimeObservation) => void;
  onAlert?: (alert: RealtimeAlert) => void;
  onStabilityUpdate?: (stability: RealtimeStabilityIndex) => void;
  enabled?: boolean;
}

export interface UseMonitoringRealtimeReturn {
  latestObservations: RealtimeObservation[];
  latestAlerts: RealtimeAlert[];
  latestStabilityIndex: RealtimeStabilityIndex | null;
  isConnected: boolean;
  connectionError: string | null;
  reconnect: () => void;
}

export function useMonitoringRealtime(options: UseMonitoringRealtimeOptions = {}): UseMonitoringRealtimeReturn {
  const {
    patientId,
    admissionId,
    onObservation,
    onAlert,
    onStabilityUpdate,
    enabled = true
  } = options;

  const [latestObservations, setLatestObservations] = useState<RealtimeObservation[]>([]);
  const [latestAlerts, setLatestAlerts] = useState<RealtimeAlert[]>([]);
  const [latestStabilityIndex, setLatestStabilityIndex] = useState<RealtimeStabilityIndex | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);

  const setupSubscription = useCallback(() => {
    if (!enabled) return;

    secureLog.log('🔌 Setting up monitoring realtime subscription');

    const channelName = patientId 
      ? `monitoring-${patientId}` 
      : 'monitoring-all';

    const newChannel = supabase.channel(channelName);

    // Subscribe to device observations
    newChannel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'monitoring_device_observations',
        ...(patientId && { filter: `patient_id=eq.${patientId}` })
      },
      (payload) => {
        secureLog.log('📊 New observation received:', payload.new);
        const observation = payload.new as RealtimeObservation;
        
        setLatestObservations(prev => {
          const updated = [observation, ...prev].slice(0, 50);
          return updated;
        });
        
        onObservation?.(observation);
      }
    );

    // Subscribe to alerts
    newChannel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'monitoring_alerts',
        ...(patientId && { filter: `patient_id=eq.${patientId}` })
      },
      (payload) => {
        secureLog.log('🚨 Alert update received:', payload.eventType, payload.new);
        const alert = payload.new as RealtimeAlert;
        
        if (payload.eventType === 'INSERT') {
          setLatestAlerts(prev => [alert, ...prev].slice(0, 20));
        } else if (payload.eventType === 'UPDATE') {
          setLatestAlerts(prev => 
            prev.map(a => a.id === alert.id ? alert : a)
          );
        }
        
        onAlert?.(alert);
      }
    );

    // Subscribe to stability index updates
    newChannel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'monitoring_stability_index',
        ...(patientId && { filter: `patient_id=eq.${patientId}` })
      },
      (payload) => {
        secureLog.log('📈 Stability index update:', payload.new);
        const stability = payload.new as RealtimeStabilityIndex;
        setLatestStabilityIndex(stability);
        onStabilityUpdate?.(stability);
      }
    );

    // Subscribe to insight moments
    newChannel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'monitoring_insight_moments',
        ...(patientId && { filter: `patient_id=eq.${patientId}` })
      },
      (payload) => {
        secureLog.log('💡 New insight moment:', payload.new);
        // Could add insight handling here
      }
    );

    // Handle connection state
    newChannel
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          secureLog.log('✅ Monitoring realtime connected');
          setIsConnected(true);
          setConnectionError(null);
        } else if (status === 'CHANNEL_ERROR') {
          secureLog.error('❌ Monitoring realtime error:', err);
          setIsConnected(false);
          setConnectionError(err?.message || 'Connection error');
        } else if (status === 'TIMED_OUT') {
          secureLog.warn('⏱️ Monitoring realtime timed out');
          setIsConnected(false);
          setConnectionError('Connection timed out');
        }
      });

    setChannel(newChannel);

    return () => {
      secureLog.log('🔌 Cleaning up monitoring realtime subscription');
      supabase.removeChannel(newChannel);
    };
  }, [enabled, patientId, onObservation, onAlert, onStabilityUpdate]);

  useEffect(() => {
    const cleanup = setupSubscription();
    return cleanup;
  }, [setupSubscription]);

  const reconnect = useCallback(() => {
    if (channel) {
      supabase.removeChannel(channel);
    }
    setConnectionError(null);
    setupSubscription();
  }, [channel, setupSubscription]);

  return {
    latestObservations,
    latestAlerts,
    latestStabilityIndex,
    isConnected,
    connectionError,
    reconnect
  };
}

/**
 * Hook specifically for the Risk Tile Grid dashboard
 */
export function useRiskTileRealtime() {
  const [patientStability, setPatientStability] = useState<Map<string, RealtimeStabilityIndex>>(new Map());
  const [activeAlerts, setActiveAlerts] = useState<Map<string, RealtimeAlert[]>>(new Map());

  useEffect(() => {
    const channel = supabase.channel('risk-tile-updates');

    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'monitoring_stability_index'
      },
      (payload) => {
        const stability = payload.new as RealtimeStabilityIndex;
        setPatientStability(prev => {
          const updated = new Map(prev);
          updated.set(stability.patient_id, stability);
          return updated;
        });
      }
    );

    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'monitoring_alerts'
      },
      (payload) => {
        const alert = payload.new as RealtimeAlert;
        if (alert.status === 'active') {
          setActiveAlerts(prev => {
            const updated = new Map(prev);
            const patientAlerts = updated.get(alert.patient_id) || [];
            if (payload.eventType === 'INSERT') {
              updated.set(alert.patient_id, [...patientAlerts, alert]);
            } else if (payload.eventType === 'UPDATE') {
              updated.set(alert.patient_id, patientAlerts.map(a => a.id === alert.id ? alert : a));
            }
            return updated;
          });
        }
      }
    );

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { patientStability, activeAlerts };
}

export default useMonitoringRealtime;
