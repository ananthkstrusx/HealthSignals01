import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface RespiratorySession {
  id: string;
  user_id: string;
  patient_id: string | null;
  session_date: string;
  recording_duration_seconds: number | null;
  audio_file_url: string | null;
  video_file_url: string | null;
  environment_data: Record<string, unknown>;
  device_info: Record<string, unknown>;
  quality_score: number | null;
  status: string;
  notes: string | null;
  created_at: string;
  patient?: {
    patient_name: string;
    patient_id: string;
  };
  ai_results?: RespiratoryAIResult[];
}

export interface RespiratoryAIResult {
  id: string;
  respiratory_rate: number | null;
  respiratory_rate_variability: number | null;
  breath_depth_index: number | null;
  inhalation_exhalation_ratio: number | null;
  breath_cycle_regularity: number | null;
  wheeze_detected: boolean;
  crackle_detected: boolean;
  stridor_detected: boolean;
  signal_quality_score: number | null;
  risk_level: string | null;
  confidence_score: number | null;
  recommendations: string[];
  model_version: string | null;
}

export interface CreateSessionInput {
  patient_id?: string;
  recording_duration_seconds?: number;
  audio_file_url?: string;
  video_file_url?: string;
  environment_data?: Record<string, unknown>;
  device_info?: Record<string, unknown>;
  quality_score?: number;
  notes?: string;
}

export const useRespiratorySessions = (patientId?: string) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: sessions, isLoading, error } = useQuery({
    queryKey: ['respiratory-sessions', user?.id, patientId],
    queryFn: async () => {
      if (!user?.id) return [];
      
      let query = supabase
        .from('respiratory_sessions')
        .select(`
          *,
          patient:respiratory_patients(patient_name, patient_id),
          ai_results:respiratory_ai_results(
            id, respiratory_rate, respiratory_rate_variability, breath_depth_index,
            inhalation_exhalation_ratio, breath_cycle_regularity, wheeze_detected,
            crackle_detected, stridor_detected, signal_quality_score, risk_level,
            confidence_score, recommendations, model_version
          )
        `)
        .eq('user_id', user.id)
        .order('session_date', { ascending: false });
      
      if (patientId) {
        query = query.eq('patient_id', patientId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as RespiratorySession[];
    },
    enabled: !!user?.id
  });

  const createSession = useMutation({
    mutationFn: async (input: CreateSessionInput) => {
      if (!user?.id) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('respiratory_sessions')
        .insert({
          user_id: user.id,
          patient_id: input.patient_id || null,
          recording_duration_seconds: input.recording_duration_seconds || null,
          audio_file_url: input.audio_file_url || null,
          video_file_url: input.video_file_url || null,
          environment_data: input.environment_data || {},
          device_info: input.device_info || {},
          quality_score: input.quality_score || null,
          status: 'pending',
          notes: input.notes || null
        } as any)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['respiratory-sessions'] });
      toast.success('Recording session created');
    },
    onError: (error) => {
      toast.error('Failed to create session: ' + error.message);
    }
  });

  const updateSessionStatus = useMutation({
    mutationFn: async ({ sessionId, status }: { sessionId: string; status: string }) => {
      const { error } = await supabase
        .from('respiratory_sessions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', sessionId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['respiratory-sessions'] });
    }
  });

  return {
    sessions: sessions || [],
    isLoading,
    error,
    createSession,
    updateSessionStatus
  };
};
