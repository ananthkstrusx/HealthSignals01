/**
 * SECURITY FIX: Secure hook for proprietary feature access control
 * Replaces all client-side email checks with server-validated permissions
 */

import { useSecurePermissions } from './useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

type AccessLevel = 'full' | 'basic' | 'none';

export const useProprietaryAccess = () => {
  const { user } = useAuth();
  const { isAdmin } = useSecurePermissions(user?.id);

  // Query proprietary access from database
  const { data: accessLevel, isLoading } = useQuery({
    queryKey: ['proprietary-access', user?.id],
    queryFn: async () => {
      if (!user?.id) return 'none';

      const { data, error } = await supabase
        .rpc('has_proprietary_rppg_access', { p_user_id: user.id });

      if (error) {
        console.error('Error checking proprietary access:', error);
        return 'basic';
      }

      return (data as AccessLevel) || 'basic';
    },
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  return {
    hasFullAccess: accessLevel === 'full' || isAdmin(),
    hasBasicAccess: accessLevel !== 'none',
    accessLevel: accessLevel || 'none',
    isLoading,
    isAdmin: isAdmin(),
  };
};
