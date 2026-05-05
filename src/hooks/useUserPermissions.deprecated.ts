import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type UserRole = 'super_user' | 'org_admin' | 'physician' | 'nurse' | 'pa_admin' | 'medical_provider' | 'patient' | 'trial_user';

interface UserPermissions {
  roles: UserRole[];
  hasRole: (role: UserRole) => boolean;
  isAdmin: () => boolean;
  isMedicalProvider: () => boolean;
  loading: boolean;
  error: string | null;
}

export const useUserPermissions = (userId?: string): UserPermissions => {
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserRoles = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!userId) {
          // Get current user if no userId provided
          const { data: { user }, error: authError } = await supabase.auth.getUser();
          if (authError || !user) {
            setRoles([]);
            return;
          }
          userId = user.id;
        }

        // Fetch user roles from new role system
        const { data: userRoles, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId);

        if (roleError) {
          console.error('Error fetching user roles:', roleError);
          setError(roleError.message);
          setRoles([]);
          return;
        }

        const fetchedRoles = userRoles?.map(ur => ur.role as UserRole) || [];
        setRoles(fetchedRoles);

      } catch (err) {
        console.error('Error in useUserPermissions:', err);
        setError('Failed to fetch user permissions');
        setRoles([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUserRoles();
  }, [userId]);

  const hasRole = (role: UserRole): boolean => {
    return roles.includes(role);
  };

  const isAdmin = (): boolean => {
    return hasRole('super_user') || hasRole('org_admin');
  };

  const isMedicalProvider = (): boolean => {
    return hasRole('physician') || hasRole('nurse') || hasRole('pa_admin') || 
           hasRole('medical_provider') || isAdmin();
  };

  return {
    roles,
    hasRole,
    isAdmin,
    isMedicalProvider,
    loading,
    error
  };
};

// SECURITY FIX: Check permissions via database, not client-side role
export const hasPermission = async (userId: string, allowedRoles: UserRole[]): Promise<boolean> => {
  if (!userId) return false;
  
  try {
    // Fetch user roles from database
    const { data: userRoles, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    
    if (error || !userRoles) return false;
    
    const roles = userRoles.map(ur => ur.role as UserRole);
    
    // Check if user has super_user role
    if (roles.includes('super_user')) return true;
    
    // Check if user's roles include any allowed roles
    return allowedRoles.some(role => roles.includes(role));
  } catch (error) {
    console.error('Error checking permissions:', error);
    return false;
  }
};

// Check feature access for current user
export const checkFeatureAccess = async (featureId: string): Promise<boolean> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return false;

    // Super users always have access
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'super_user')
      .single();

    return !!userRoles;
  } catch (error) {
    console.error('Error checking feature access:', error);
    return false;
  }
};