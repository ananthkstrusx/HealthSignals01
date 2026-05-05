import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/roles';

/**
 * Hook to fetch the current user's role from the user_roles table
 * This provides secure, server-side validated role information
 */
export const useCurrentUserRole = () => {
  const { user } = useAuth();
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCurrentUserRole = async () => {
      if (!user?.id) {
        setCurrentRole(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Error fetching current user role:', error);
          setCurrentRole(null);
        } else {
          setCurrentRole(data?.role as UserRole || null);
        }
      } catch (error) {
        console.error('Error in useCurrentUserRole:', error);
        setCurrentRole(null);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUserRole();
  }, [user?.id]);

  return { currentRole, loading };
};
