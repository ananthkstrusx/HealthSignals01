import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { z } from 'zod';

export interface CommunicationLog {
  id: string;
  senior_id: string;
  initiator_id: string;
  participant_ids: string[];
  communication_type: 'video_call' | 'voice_call' | 'message';
  status: 'initiated' | 'ongoing' | 'completed' | 'missed' | 'declined' | 'failed';
  duration_seconds: number | null;
  call_quality_rating: number | null;
  notes: string | null;
  metadata: Record<string, any>;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useCommunicationLogs(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch communication logs
  const { data: logs = [], isLoading, error } = useQuery({
    queryKey: ['communication-logs', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      const { data, error } = await supabase
        .from('senior_communication_logs')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .order('started_at', { ascending: false })
        .limit(30);

      if (error) throw error;
      return data as CommunicationLog[];
    },
    enabled: !!effectiveSeniorId
  });

  // Start communication mutation
  const startCommunication = useMutation({
    mutationFn: async (logData: {
      communication_type: CommunicationLog['communication_type'];
      participant_ids: string[];
      metadata?: Record<string, any>;
    }) => {
      // SECURITY FIX: Validate input data
      const validationSchema = z.object({
        communication_type: z.enum(['video_call', 'voice_call', 'message']),
        participant_ids: z.array(z.string().uuid()).min(1).max(10),
      });

      try {
        validationSchema.parse({
          communication_type: logData.communication_type,
          participant_ids: logData.participant_ids,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          throw new Error(error.errors[0]?.message || 'Invalid input data');
        }
        throw error;
      }

      const { data, error } = await supabase
        .from('senior_communication_logs')
        .insert({
          senior_id: effectiveSeniorId!,
          initiator_id: user!.id,
          ...logData,
          status: 'initiated'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communication-logs'] });
      toast.success('Communication started');
    },
    onError: (error: Error) => {
      toast.error(`Failed to start communication: ${error.message}`);
    }
  });

  // End communication mutation
  const endCommunication = useMutation({
    mutationFn: async ({ 
      logId, 
      status, 
      durationSeconds 
    }: { 
      logId: string; 
      status: CommunicationLog['status']; 
      durationSeconds?: number;
    }) => {
      const { error } = await supabase
        .from('senior_communication_logs')
        .update({
          status,
          ended_at: new Date().toISOString(),
          duration_seconds: durationSeconds
        })
        .eq('id', logId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['communication-logs'] });
    }
  });

  return {
    logs,
    isLoading,
    error,
    startCommunication: startCommunication.mutate,
    endCommunication: endCommunication.mutate,
    isStarting: startCommunication.isPending
  };
}
