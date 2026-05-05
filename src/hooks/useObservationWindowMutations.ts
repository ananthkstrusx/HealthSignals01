/**
 * useObservationWindowMutations Hook
 * Mutation hooks for observation window CRUD operations with audit logging
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const AUTHORIZED_CONTROLLER_EMAIL = 'asubramanian@forecura.ai';

interface CreateWindowData {
  window_name: string;
  protocol_id: string;
  window_start_date: string;
  window_end_date: string;
}

interface UpdateWindowData extends Partial<CreateWindowData> {
  id: string;
}

const logAuditEvent = async (
  actionType: string,
  entityType: string,
  entityId: string | null,
  actionDetails: Record<string, unknown>,
  userEmail: string
) => {
  try {
    await supabase.rpc('log_ctm_audit', {
      p_action_type: actionType,
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_action_details: { ...actionDetails, performed_by_email: userEmail },
    });
  } catch (error) {
    console.error('Failed to log audit event:', error);
  }
};

const calculateDurationDays = (startDate: string, endDate: string): number => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const useCreateObservationWindow = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();

  return useMutation({
    mutationFn: async (data: CreateWindowData) => {
      const isAuthorized = user?.email === AUTHORIZED_CONTROLLER_EMAIL || hasPermission(['super_user']);
      
      if (!isAuthorized) {
        throw new Error('Unauthorized: Only authorized controllers or super users can create observation windows');
      }

      // Calculate duration
      const durationDays = calculateDurationDays(data.window_start_date, data.window_end_date);

      const { data: window, error } = await supabase
        .from('ctm_observation_windows')
        .insert({
          window_name: data.window_name,
          protocol_id: data.protocol_id,
          window_start_date: data.window_start_date,
          window_end_date: data.window_end_date,
          window_duration_days: durationDays,
          is_locked: false,
          data_points_count: 0,
        })
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'OBSERVATION_WINDOW_CREATED',
        'OBSERVATION_WINDOW',
        window.id,
        {
          window_name: data.window_name,
          protocol_id: data.protocol_id,
          start_date: data.window_start_date,
          end_date: data.window_end_date,
          duration_days: durationDays,
        },
        user?.email || 'unknown'
      );

      return window;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-observation-windows'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Observation window created successfully');
    },
    onError: (error) => {
      toast.error(`Failed to create observation window: ${error.message}`);
    },
  });
};

export const useUpdateObservationWindow = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();

  return useMutation({
    mutationFn: async (data: UpdateWindowData) => {
      const isAuthorized = user?.email === AUTHORIZED_CONTROLLER_EMAIL || hasPermission(['super_user']);
      
      if (!isAuthorized) {
        throw new Error('Unauthorized: Only authorized controllers or super users can update observation windows');
      }

      // Check if window is locked
      const { data: existing, error: checkError } = await supabase
        .from('ctm_observation_windows')
        .select('is_locked, window_name')
        .eq('id', data.id)
        .single();

      if (checkError) throw checkError;

      if (existing?.is_locked) {
        throw new Error('Cannot modify a locked observation window');
      }

      const { id, ...updateData } = data;
      
      // Calculate duration if dates are provided
      let durationDays: number | undefined;
      if (updateData.window_start_date && updateData.window_end_date) {
        durationDays = calculateDurationDays(updateData.window_start_date, updateData.window_end_date);
      }
      
      const updatePayload: Record<string, unknown> = {
        ...updateData,
      };
      
      if (durationDays !== undefined) {
        updatePayload.window_duration_days = durationDays;
      }

      const { data: window, error } = await supabase
        .from('ctm_observation_windows')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'OBSERVATION_WINDOW_UPDATED',
        'OBSERVATION_WINDOW',
        id,
        {
          window_name: existing.window_name,
          updated_fields: Object.keys(updateData),
        },
        user?.email || 'unknown'
      );

      return window;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-observation-windows'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Observation window updated successfully');
    },
    onError: (error) => {
      toast.error(`Failed to update observation window: ${error.message}`);
    },
  });
};

export const useLockObservationWindow = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ windowId, reason }: { windowId: string; reason: string }) => {
      // Only authorized controller can lock windows
      if (user?.email !== AUTHORIZED_CONTROLLER_EMAIL) {
        throw new Error('Unauthorized: Only the authorized controller can lock observation windows');
      }

      const { data: window, error } = await supabase
        .from('ctm_observation_windows')
        .update({
          is_locked: true,
          locked_at: new Date().toISOString(),
          locked_by: user.id,
          lock_reason: reason,
        })
        .eq('id', windowId)
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'OBSERVATION_WINDOW_LOCKED',
        'OBSERVATION_WINDOW',
        windowId,
        {
          window_name: window.window_name,
          lock_reason: reason,
          locked_by: user.email,
        },
        user.email
      );

      return window;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-observation-windows'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Observation window locked successfully');
    },
    onError: (error) => {
      toast.error(`Failed to lock observation window: ${error.message}`);
    },
  });
};

export const useDeleteObservationWindow = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (windowId: string) => {
      // Only authorized controller can delete windows
      if (user?.email !== AUTHORIZED_CONTROLLER_EMAIL) {
        throw new Error('Unauthorized: Only the authorized controller can delete observation windows');
      }

      // Check if window is locked or has data points
      const { data: existing, error: checkError } = await supabase
        .from('ctm_observation_windows')
        .select('is_locked, window_name, data_points_count')
        .eq('id', windowId)
        .single();

      if (checkError) throw checkError;

      if (existing?.is_locked) {
        throw new Error('Cannot delete a locked observation window');
      }

      if (existing?.data_points_count && existing.data_points_count > 0) {
        throw new Error('Cannot delete observation window with associated data points');
      }

      const { error } = await supabase
        .from('ctm_observation_windows')
        .delete()
        .eq('id', windowId);

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'OBSERVATION_WINDOW_DELETED',
        'OBSERVATION_WINDOW',
        windowId,
        {
          window_name: existing.window_name,
          deleted_by: user.email,
        },
        user.email
      );

      return { id: windowId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-observation-windows'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Observation window deleted successfully');
    },
    onError: (error) => {
      toast.error(`Failed to delete observation window: ${error.message}`);
    },
  });
};
