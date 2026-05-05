
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { validateRole } from '../types';
import { useCurrentUserRole } from '@/hooks/useCurrentUserRole';
import { canAssignRole, getRoleAssignmentDenialReason } from '@/utils/roleHierarchy';
import { requiresApproval, getApprovalRequirementMessage } from '@/utils/roleApprovalLogic';
import { useRoleApprovals } from '@/hooks/useRoleApprovals';
import { UserRole } from '@/types/user';
import { secureLog } from '@/utils/secureLogger';

export const useUserOperations = (fetchUsers: () => Promise<void>) => {
  const { toast } = useToast();
  const { currentRole } = useCurrentUserRole();
  const { createApprovalRequest } = useRoleApprovals();
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [protectedSuperUsers, setProtectedSuperUsers] = useState<string[]>([]);
  
  const targetSuperUserEmail = protectedSuperUsers[0] || ''; // For backward compatibility

  // Fetch protected super users from database
  useEffect(() => {
    const fetchProtectedUsers = async () => {
      try {
        // First, get protected user IDs from user_roles
        const { data: roleData, error: roleError } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('protected', true)
          .eq('role', 'super_user');

        if (roleError) {
          secureLog.error('Error fetching protected user roles:', roleError);
          return;
        }

        if (!roleData || roleData.length === 0) {
          return;
        }

        // Then fetch the email addresses from profiles
        const userIds = roleData.map(r => r.user_id);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('contact_email')
          .in('id', userIds);

        if (profileError) {
          secureLog.error('Error fetching protected user profiles:', profileError);
          return;
        }

        if (profileData && profileData.length > 0) {
          const emails = profileData
            .map(p => p.contact_email)
            .filter(Boolean) as string[];
          
          secureLog.log('Protected super users loaded');
          setProtectedSuperUsers(emails);
        }
      } catch (error) {
        secureLog.error('Error fetching protected super users:', error);
      }
    };

    fetchProtectedUsers();
  }, []);

  const updateUserRole = async (userId: string, userEmail: string, newRole: string) => {
    setIsUpdatingRole(true);
    
    try {
      // Special handling for protected super users to ensure super_user role
      if (protectedSuperUsers.includes(userEmail) && newRole !== 'super_user') {
        toast({
          title: 'Role Update Restricted',
          description: `${userEmail} must remain as a super_user for system access.`,
          variant: 'destructive'
        });
        return;
      }
      
      // Validate that the role is a valid UserRole
      const validatedRole = validateRole(newRole);
      
      // Check role hierarchy - prevent assigning higher-privileged roles
      if (currentRole && !canAssignRole(currentRole, validatedRole as UserRole)) {
        toast({
          title: 'Insufficient Privileges',
          description: getRoleAssignmentDenialReason(currentRole, validatedRole as UserRole),
          variant: 'destructive'
        });
        return;
      }

      // Check if approval is required for this role change
      if (currentRole && requiresApproval(currentRole, validatedRole as UserRole)) {
        // Get current user role
        const { data: currentRoleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .maybeSingle();

        // Create approval request instead of direct update
        const success = await createApprovalRequest(
          userId,
          validatedRole as UserRole,
          currentRoleData?.role as UserRole || null,
          `Role change requested for ${userEmail} to ${validatedRole}`
        );

        if (success) {
          toast({
            title: 'Approval Required',
            description: getApprovalRequirementMessage(validatedRole as UserRole),
          });
        }
        return;
      }
      
      secureLog.log('Updating user role');
      
      // Check if user already has a role in user_roles table
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      // SECURITY: Check if target user is protected before allowing role update
      const { data: isProtected, error: protectedCheckError } = await supabase
        .rpc('is_user_protected', { p_user_id: userId });

      if (protectedCheckError) {
        secureLog.error('Error checking protected status:', protectedCheckError);
        throw new Error('Failed to verify user protection status');
      }

      if (isProtected) {
        toast({
          title: 'Role Update Restricted',
          description: 'Cannot modify roles for protected users. This user is system-protected.',
          variant: 'destructive'
        });
        return;
      }

      let error;
      if (existingRole) {
        // Update existing role
        const result = await supabase
          .from('user_roles')
          .update({ role: validatedRole })
          .eq('user_id', userId);
        error = result.error;
      } else {
        // Insert new role
        const result = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: validatedRole });
        error = result.error;
      }

      if (error) {
        secureLog.error('Role update error:', error);
        throw error;
      }
      
      secureLog.log('Successfully updated user role');
      
      toast({
        title: 'Role Updated',
        description: `Successfully updated ${userEmail} to ${validatedRole}`,
      });
      
      // Refresh the user list immediately
      await fetchUsers();
    } catch (error: any) {
      secureLog.error('Error updating user role:', error);
      toast({
        title: 'Error updating role',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const toggleUserActive = async (userId: string, userEmail: string, active: boolean) => {
    setIsUpdatingStatus(true);
    
    try {
      // Special handling for protected super users to ensure account remains active
      if (protectedSuperUsers.includes(userEmail) && !active) {
        toast({
          title: 'Status Update Restricted',
          description: `${userEmail} must remain active for system access.`,
          variant: 'destructive'
        });
        return;
      }
      
      secureLog.log('Updating user active status');
      
      // Update user active status in profiles table
      const { error } = await supabase
        .from('profiles')
        .update({ 
          is_active: active,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) {
        secureLog.error('Status update error:', error);
        throw error;
      }
      
      secureLog.log('Successfully updated user active status');
      
      toast({
        title: active ? 'User Activated' : 'User Deactivated',
        description: `Successfully ${active ? 'activated' : 'deactivated'} ${userEmail}`,
      });
      
      // Refresh the user list immediately
      await fetchUsers();
    } catch (error: any) {
      secureLog.error('Error updating user status:', error);
      toast({
        title: 'Error updating user status',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return {
    isUpdatingRole,
    isUpdatingStatus,
    targetSuperUserEmail,
    protectedSuperUsers,
    currentRole,
    updateUserRole,
    toggleUserActive
  };
};
