/**
 * useProtocolMutations Hook
 * Mutation hooks for protocol CRUD operations with audit logging
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const AUTHORIZED_CONTROLLER_EMAIL = 'asubramanian@forecura.ai';

interface CreateProtocolData {
  protocol_id: string;
  protocol_name: string;
  study_phase: string;
  trial_start_date: string;
  trial_end_date?: string;
  sponsor_name?: string;
  principal_investigator?: string;
  irb_approval_number?: string;
  description?: string;
}

interface UpdateProtocolData extends Partial<CreateProtocolData> {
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

export const useCreateProtocol = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();

  return useMutation({
    mutationFn: async (data: CreateProtocolData) => {
      const isAuthorized = user?.email === AUTHORIZED_CONTROLLER_EMAIL || hasPermission(['super_user']);
      
      if (!isAuthorized) {
        throw new Error('Unauthorized: Only authorized controllers or super users can create protocols');
      }

      const { data: protocol, error } = await supabase
        .from('ctm_trial_protocols')
        .insert({
          protocol_id: data.protocol_id,
          protocol_name: data.protocol_name,
          study_phase: data.study_phase,
          trial_start_date: data.trial_start_date,
          trial_end_date: data.trial_end_date || null,
          sponsor_name: data.sponsor_name || null,
          principal_investigator: data.principal_investigator || null,
          irb_approval_number: data.irb_approval_number || null,
          description: data.description || null,
          is_active: true,
          is_locked: false,
        })
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'PROTOCOL_CREATED',
        'TRIAL_PROTOCOL',
        protocol.id,
        {
          protocol_id: data.protocol_id,
          protocol_name: data.protocol_name,
          study_phase: data.study_phase,
        },
        user?.email || 'unknown'
      );

      return protocol;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-trial-protocols'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Protocol created successfully');
    },
    onError: (error) => {
      toast.error(`Failed to create protocol: ${error.message}`);
    },
  });
};

export const useUpdateProtocol = () => {
  const queryClient = useQueryClient();
  const { user, hasPermission } = useAuth();

  return useMutation({
    mutationFn: async (data: UpdateProtocolData) => {
      const isAuthorized = user?.email === AUTHORIZED_CONTROLLER_EMAIL || hasPermission(['super_user']);
      
      if (!isAuthorized) {
        throw new Error('Unauthorized: Only authorized controllers or super users can update protocols');
      }

      // Check if protocol is locked
      const { data: existing, error: checkError } = await supabase
        .from('ctm_trial_protocols')
        .select('is_locked, protocol_id')
        .eq('id', data.id)
        .single();

      if (checkError) throw checkError;

      if (existing?.is_locked) {
        throw new Error('Cannot modify a locked protocol');
      }

      const { id, ...updateData } = data;
      
      const { data: protocol, error } = await supabase
        .from('ctm_trial_protocols')
        .update({
          ...updateData,
          trial_end_date: updateData.trial_end_date || null,
          sponsor_name: updateData.sponsor_name || null,
          principal_investigator: updateData.principal_investigator || null,
          irb_approval_number: updateData.irb_approval_number || null,
          description: updateData.description || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'PROTOCOL_UPDATED',
        'TRIAL_PROTOCOL',
        id,
        {
          protocol_id: existing.protocol_id,
          updated_fields: Object.keys(updateData),
        },
        user?.email || 'unknown'
      );

      return protocol;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-trial-protocols'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Protocol updated successfully');
    },
    onError: (error) => {
      toast.error(`Failed to update protocol: ${error.message}`);
    },
  });
};

export const useLockProtocol = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ protocolId, reason }: { protocolId: string; reason: string }) => {
      // Only authorized controller can lock protocols
      if (user?.email !== AUTHORIZED_CONTROLLER_EMAIL) {
        throw new Error('Unauthorized: Only the authorized controller can lock protocols');
      }

      const { data: protocol, error } = await supabase
        .from('ctm_trial_protocols')
        .update({
          is_locked: true,
          locked_at: new Date().toISOString(),
          locked_by: user.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', protocolId)
        .select()
        .single();

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'PROTOCOL_LOCKED',
        'TRIAL_PROTOCOL',
        protocolId,
        {
          protocol_id: protocol.protocol_id,
          lock_reason: reason,
          locked_by: user.email,
        },
        user.email
      );

      return protocol;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-trial-protocols'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Protocol locked successfully');
    },
    onError: (error) => {
      toast.error(`Failed to lock protocol: ${error.message}`);
    },
  });
};

export const useDeleteProtocol = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (protocolId: string) => {
      // Only authorized controller can delete protocols
      if (user?.email !== AUTHORIZED_CONTROLLER_EMAIL) {
        throw new Error('Unauthorized: Only the authorized controller can delete protocols');
      }

      // Check if protocol is locked or has associated data
      const { data: existing, error: checkError } = await supabase
        .from('ctm_trial_protocols')
        .select('is_locked, protocol_id')
        .eq('id', protocolId)
        .single();

      if (checkError) throw checkError;

      if (existing?.is_locked) {
        throw new Error('Cannot delete a locked protocol');
      }

      // Check for associated observation windows
      const { count } = await supabase
        .from('ctm_observation_windows')
        .select('*', { count: 'exact', head: true })
        .eq('protocol_id', protocolId);

      if (count && count > 0) {
        throw new Error('Cannot delete protocol with associated observation windows');
      }

      const { error } = await supabase
        .from('ctm_trial_protocols')
        .delete()
        .eq('id', protocolId);

      if (error) throw error;

      // Log audit event
      await logAuditEvent(
        'PROTOCOL_DELETED',
        'TRIAL_PROTOCOL',
        protocolId,
        {
          protocol_id: existing.protocol_id,
          deleted_by: user.email,
        },
        user.email
      );

      return { id: protocolId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ctm-trial-protocols'] });
      queryClient.invalidateQueries({ queryKey: ['ctm-audit-logs'] });
      toast.success('Protocol deleted successfully');
    },
    onError: (error) => {
      toast.error(`Failed to delete protocol: ${error.message}`);
    },
  });
};
