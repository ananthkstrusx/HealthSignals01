
/**
 * SECURITY FIX: Server-validated AI service permissions
 * Replaces client-side email checks with database-driven access control
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from './useSecurePermissions';

interface AiServicePermissions {
  role: string;
  service_module: string;
  tab_permissions: string[];
  enabled: boolean;
}

export const useAiServicePermissions = (serviceModule: string) => {
  const { user } = useAuth();
  const { isAdmin } = useSecurePermissions(user?.id);
  const [allowedTabs, setAllowedTabs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPermissions();
  }, [user?.id, serviceModule]);

  const fetchPermissions = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      // SECURITY: Use server-validated permissions
      const { data: userPermissions, error: permError } = await supabase
        .rpc('get_user_ai_permissions', { p_user_id: user.id });

      if (permError) {
        console.error('Error fetching user permissions:', permError);
        setAllowedTabs([]);
        setLoading(false);
        return;
      }

      // Filter permissions for this specific service module
      const modulePermissions = userPermissions?.find(
        (perm: any) => perm.service_module === serviceModule && perm.enabled
      );

      if (modulePermissions) {
        const tabs = Array.isArray(modulePermissions.tab_permissions) 
          ? modulePermissions.tab_permissions.filter((tab: any): tab is string => typeof tab === 'string')
          : [];
        setAllowedTabs(tabs);
      } else {
        // No specific permissions found
        setAllowedTabs([]);
      }
    } catch (error) {
      console.error('Error in fetchPermissions:', error);
      setAllowedTabs([]);
    } finally {
      setLoading(false);
    }
  };

  const hasTabPermission = (tabId: string): boolean => {
    return allowedTabs.includes(tabId);
  };

  const isSuperUser = (): boolean => {
    return isAdmin();
  };

  return {
    allowedTabs,
    loading,
    hasTabPermission,
    isSuperUser
  };
};
