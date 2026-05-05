import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { z } from 'zod';

export interface SeniorHealthUpdate {
  id: string;
  senior_id: string;
  update_type: 'vitals' | 'medication' | 'appointment' | 'alert' | 'milestone' | 'general';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  vitals_data: Record<string, any> | null;
  biomarkers_data: Record<string, any> | null;
  related_to_ids: string[] | null;
  notify_family: boolean;
  notify_caregivers: boolean;
  auto_generated: boolean;
  acknowledged_by: string[] | null;
  resolved_at: string | null;
  resolved_by: string | null;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export function useSeniorHealthUpdates(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch health updates
  const { data: healthUpdates = [], isLoading, error } = useQuery({
    queryKey: ['senior-health-updates', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      const { data, error } = await supabase
        .from('senior_health_updates')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as SeniorHealthUpdate[];
    },
    enabled: !!effectiveSeniorId
  });

  // Create health update mutation
  const createHealthUpdate = useMutation({
    mutationFn: async (updateData: Omit<SeniorHealthUpdate, 'id' | 'created_at' | 'updated_at' | 'senior_id'>) => {
      // SECURITY FIX: Validate input data
      const validationSchema = z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().min(1).max(5000),
        update_type: z.enum(['vitals', 'medication', 'appointment', 'alert', 'milestone', 'general']),
        severity: z.enum(['info', 'warning', 'critical']),
      });

      try {
        validationSchema.parse({
          title: updateData.title,
          description: updateData.description,
          update_type: updateData.update_type,
          severity: updateData.severity,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          throw new Error(error.errors[0]?.message || 'Invalid input data');
        }
        throw error;
      }

      const { data, error } = await supabase
        .from('senior_health_updates')
        .insert({
          senior_id: effectiveSeniorId!,
          ...updateData
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-health-updates'] });
      toast.success('Health update created');
    },
    onError: (error: Error) => {
      toast.error(`Failed to create update: ${error.message}`);
    }
  });

  // Acknowledge/Resolve update mutation
  const acknowledgeUpdate = useMutation({
    mutationFn: async (updateId: string) => {
      const update = healthUpdates.find(u => u.id === updateId);
      const acknowledgedBy = update?.acknowledged_by || [];
      
      if (!acknowledgedBy.includes(user!.id)) {
        acknowledgedBy.push(user!.id);
      }

      const { error } = await supabase
        .from('senior_health_updates')
        .update({ 
          acknowledged_by: acknowledgedBy,
          resolved_at: new Date().toISOString(),
          resolved_by: user!.id,
        })
        .eq('id', updateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-health-updates'] });
      toast.success('Alert resolved successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to resolve alert: ${error.message}`);
    }
  });

  const unacknowledgedCount = healthUpdates.filter(
    u => !u.acknowledged_by?.includes(user?.id || '')
  ).length;

  return {
    healthUpdates,
    isLoading,
    error,
    createHealthUpdate: createHealthUpdate.mutate,
    acknowledgeUpdate: acknowledgeUpdate.mutate,
    unacknowledgedCount,
    isCreating: createHealthUpdate.isPending
  };
}
