import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { UserRole } from '@/types/user';
import { Database } from '@/integrations/supabase/types';

type DbUserRole = Database['public']['Enums']['user_role'];

export interface RoleApprovalRequest {
  id: string;
  user_id: string;
  requested_by: string;
  previous_role: DbUserRole | null;
  requested_role: DbUserRole;
  justification: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  // Populated via joins
  user_email?: string;
  user_name?: string;
  requester_email?: string;
  requester_name?: string;
  reviewer_email?: string;
  reviewer_name?: string;
}

export const useRoleApprovals = () => {
  const [approvalRequests, setApprovalRequests] = useState<RoleApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchApprovalRequests = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('role_approval_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setApprovalRequests((data || []) as RoleApprovalRequest[]);
    } catch (error: any) {
      console.error('Error fetching approval requests:', error);
      toast({
        title: 'Error',
        description: 'Failed to load approval requests',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createApprovalRequest = async (
    userId: string,
    requestedRole: UserRole,
    previousRole: UserRole | null,
    justification?: string
  ): Promise<boolean> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      
      if (!currentUser.user) {
        throw new Error('Not authenticated');
      }

      const { error } = await supabase
        .from('role_approval_requests')
        .insert({
          user_id: userId,
          requested_by: currentUser.user.id,
          previous_role: previousRole as DbUserRole | null,
          requested_role: requestedRole as DbUserRole,
          justification: justification || null,
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: 'Approval Request Created',
        description: 'Role change request has been submitted for approval',
      });

      await fetchApprovalRequests();
      return true;
    } catch (error: any) {
      console.error('Error creating approval request:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create approval request',
        variant: 'destructive',
      });
      return false;
    }
  };

  const approveRequest = async (requestId: string): Promise<boolean> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      
      if (!currentUser.user) {
        throw new Error('Not authenticated');
      }

      const { error } = await supabase
        .from('role_approval_requests')
        .update({
          status: 'approved',
          reviewed_by: currentUser.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Request Approved',
        description: 'Role change has been approved and applied',
      });

      await fetchApprovalRequests();
      return true;
    } catch (error: any) {
      console.error('Error approving request:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve request',
        variant: 'destructive',
      });
      return false;
    }
  };

  const rejectRequest = async (requestId: string): Promise<boolean> => {
    try {
      const { data: currentUser } = await supabase.auth.getUser();
      
      if (!currentUser.user) {
        throw new Error('Not authenticated');
      }

      const { error } = await supabase
        .from('role_approval_requests')
        .update({
          status: 'rejected',
          reviewed_by: currentUser.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Request Rejected',
        description: 'Role change request has been rejected',
      });

      await fetchApprovalRequests();
      return true;
    } catch (error: any) {
      console.error('Error rejecting request:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject request',
        variant: 'destructive',
      });
      return false;
    }
  };

  useEffect(() => {
    fetchApprovalRequests();

    // Set up realtime subscription
    const subscription = supabase
      .channel('role_approval_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'role_approval_requests',
        },
        () => {
          fetchApprovalRequests();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return {
    approvalRequests,
    loading,
    fetchApprovalRequests,
    createApprovalRequest,
    approveRequest,
    rejectRequest,
  };
};
