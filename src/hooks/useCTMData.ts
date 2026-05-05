/**
 * useCTMData Hook
 * Fetches and manages CTM configuration and data
 * Read-only by default, with authorized controller actions
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const AUTHORIZED_CONTROLLER_EMAIL = 'asubramanian@forecura.ai';

export interface CTMConfiguration {
  id: string;
  trial_mode_enabled: boolean;
  authorized_controller_email: string;
  authorized_controller_user_id: string | null;
  read_only_enforcement: boolean;
  last_mode_change_at: string | null;
  last_mode_change_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrialProtocol {
  id: string;
  protocol_id: string;
  protocol_name: string;
  study_phase: string;
  trial_start_date: string;
  trial_end_date: string | null;
  is_active: boolean;
  is_locked: boolean;
  locked_at: string | null;
  locked_by: string | null;
  sponsor_name: string | null;
  principal_investigator: string | null;
  irb_approval_number: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ObservationWindow {
  id: string;
  protocol_id: string;
  window_name: string;
  window_start_date: string;
  window_end_date: string;
  window_duration_days: number;
  is_locked: boolean;
  locked_at: string | null;
  locked_by: string | null;
  lock_reason: string | null;
  data_points_count: number;
  created_at: string;
}

export interface DataQualityMetrics {
  id: string;
  protocol_id: string;
  observation_window_id: string | null;
  completeness_percentage: number;
  vitals_coverage: number;
  biomarkers_coverage: number;
  imaging_coverage: number;
  lab_results_coverage: number;
  missing_data_count: number;
  adherence_rate: number;
  quality_score: number;
  computed_at: string;
}

export interface VersionLockedAnalysis {
  id: string;
  protocol_id: string;
  observation_window_id: string | null;
  model_name: string;
  model_version: string;
  model_hash: string | null;
  analysis_output: Record<string, unknown>;
  output_timestamp: string;
  no_adaptive_behavior_confirmed: boolean;
  verification_signature: string | null;
  created_at: string;
}

export interface CohortSummary {
  id: string;
  protocol_id: string;
  observation_window_id: string | null;
  total_participants: number;
  active_participants: number;
  completed_participants: number;
  withdrawn_participants: number;
  age_range_min: number | null;
  age_range_max: number | null;
  gender_distribution: Record<string, number>;
  aggregated_metrics: Record<string, unknown>;
  summary_generated_at: string;
}

export interface AuditLog {
  id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  performed_by: string;
  performed_by_email: string | null;
  action_details: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export const useCTMConfiguration = () => {
  return useQuery({
    queryKey: ['ctm-configuration'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ctm_configuration')
        .select('*')
        .single();
      
      if (error) throw error;
      return data as CTMConfiguration;
    },
  });
};

export const useCTMTrialProtocols = () => {
  return useQuery({
    queryKey: ['ctm-trial-protocols'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ctm_trial_protocols')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as TrialProtocol[];
    },
  });
};

export const useCTMObservationWindows = (protocolId?: string) => {
  return useQuery({
    queryKey: ['ctm-observation-windows', protocolId],
    queryFn: async () => {
      let query = supabase
        .from('ctm_observation_windows')
        .select('*')
        .order('window_start_date', { ascending: true });
      
      if (protocolId) {
        query = query.eq('protocol_id', protocolId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as ObservationWindow[];
    },
    enabled: !!protocolId || true,
  });
};

export const useCTMDataQualityMetrics = (protocolId?: string) => {
  return useQuery({
    queryKey: ['ctm-data-quality-metrics', protocolId],
    queryFn: async () => {
      let query = supabase
        .from('ctm_data_quality_metrics')
        .select('*')
        .order('computed_at', { ascending: false });
      
      if (protocolId) {
        query = query.eq('protocol_id', protocolId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as DataQualityMetrics[];
    },
  });
};

export const useCTMVersionLockedAnalyses = (protocolId?: string) => {
  return useQuery({
    queryKey: ['ctm-version-locked-analyses', protocolId],
    queryFn: async () => {
      let query = supabase
        .from('ctm_version_locked_analyses')
        .select('*')
        .order('output_timestamp', { ascending: false });
      
      if (protocolId) {
        query = query.eq('protocol_id', protocolId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as VersionLockedAnalysis[];
    },
  });
};

export const useCTMCohortSummaries = (protocolId?: string) => {
  return useQuery({
    queryKey: ['ctm-cohort-summaries', protocolId],
    queryFn: async () => {
      let query = supabase
        .from('ctm_cohort_summaries')
        .select('*')
        .order('summary_generated_at', { ascending: false });
      
      if (protocolId) {
        query = query.eq('protocol_id', protocolId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as CohortSummary[];
    },
  });
};

export const useCTMAuditLogs = (limit = 50) => {
  return useQuery({
    queryKey: ['ctm-audit-logs', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ctm_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return data as AuditLog[];
    },
  });
};

export const useIsAuthorizedController = () => {
  const { user } = useAuth();
  return user?.email === AUTHORIZED_CONTROLLER_EMAIL;
};

export const useToggleTrialMode = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      if (user?.email !== AUTHORIZED_CONTROLLER_EMAIL) {
        throw new Error('Unauthorized: Only the authorized controller can toggle Trial Mode');
      }

      const { data, error } = await supabase
        .from('ctm_configuration')
        .update({
          trial_mode_enabled: enabled,
          last_mode_change_at: new Date().toISOString(),
          last_mode_change_by: user.id,
        })
        .eq('id', '00000000-0000-0000-0000-000000000001')
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await supabase.rpc('log_ctm_audit', {
        p_action_type: enabled ? 'MODE_ENABLED' : 'MODE_DISABLED',
        p_entity_type: 'CTM_CONFIGURATION',
        p_entity_id: '00000000-0000-0000-0000-000000000001',
        p_action_details: { enabled, changed_by: user.email },
      });

      return data;
    },
    onSuccess: (_, enabled) => {
      queryClient.invalidateQueries({ queryKey: ['ctm-configuration'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success(`Trial Mode ${enabled ? 'enabled' : 'disabled'} successfully`);
    },
    onError: (error) => {
      toast.error(`Failed to toggle Trial Mode: ${error.message}`);
    },
  });
};

export const useCTMData = () => {
  const configuration = useCTMConfiguration();
  const protocols = useCTMTrialProtocols();
  const observationWindows = useCTMObservationWindows();
  const dataQuality = useCTMDataQualityMetrics();
  const versionLockedAnalyses = useCTMVersionLockedAnalyses();
  const cohortSummaries = useCTMCohortSummaries();
  const auditLogs = useCTMAuditLogs();
  const isAuthorizedController = useIsAuthorizedController();
  const toggleTrialMode = useToggleTrialMode();

  const isLoading = 
    configuration.isLoading || 
    protocols.isLoading || 
    observationWindows.isLoading ||
    dataQuality.isLoading ||
    versionLockedAnalyses.isLoading ||
    cohortSummaries.isLoading ||
    auditLogs.isLoading;

  return {
    configuration: configuration.data,
    protocols: protocols.data || [],
    observationWindows: observationWindows.data || [],
    dataQuality: dataQuality.data || [],
    versionLockedAnalyses: versionLockedAnalyses.data || [],
    cohortSummaries: cohortSummaries.data || [],
    auditLogs: auditLogs.data || [],
    isLoading,
    isAuthorizedController,
    toggleTrialMode,
  };
};

export default useCTMData;
