
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';
import { secureLog } from '@/utils/secureLogger';

export const useUserPermissions = () => {
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  // Menu-level permissions loaded from role_permissions table (RBAC authoritative source)
  const [menuPermissions, setMenuPermissions] = useState<Set<string>>(new Set());
  const [menuPermissionsLoaded, setMenuPermissionsLoaded] = useState(false);
  
  // Fetch user's permissions based on ALL their roles (multi-role support)
  const fetchUserPermissions = async (userId: string) => {
    try {
      // Fetch ALL roles for this user
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);
      
      if (roleError) {
        secureLog.error('Error fetching user roles', { errorType: roleError.code });
        return;
      }
      
      if (!roleData || roleData.length === 0) {
        secureLog.info('No roles found for user');
        return;
      }
      
      secureLog.info('User roles from user_roles', { count: roleData.length });

      const allRoles = roleData.map(r => r.role);

      // Fetch feature permissions for ALL roles
      const { data: permData, error: permError } = await supabase
        .from('role_permissions')
        .select('permission')
        .in('role', allRoles);
      
      if (permError) {
        secureLog.error('Error fetching permissions', { errorType: permError.code });
        return;
      }

      // Deduplicate permissions across roles
      const permissions = [...new Set(permData?.map(p => p.permission) || [])];
      secureLog.info('User permissions fetched', { count: permissions.length });
      setUserPermissions(permissions);

      // Build menu-level permission set (the authoritative RBAC source)
      // Only mark as loaded if we actually have permissions — empty table means fall back to hardcoded roles
      if (permissions.length > 0) {
        setMenuPermissions(new Set(permissions));
        setMenuPermissionsLoaded(true);
      }
      
    } catch (error) {
      secureLog.error('Error in fetchUserPermissions', { errorType: error?.name });
    }
  };

  // DEPRECATED: Use server-validated permissions via useSecurePermissions
  const hasPermission = (user: any, allowedRoles: UserRole[]): boolean => {
    if (!user) return false;
    secureLog.warn('DEPRECATED: Client-side permission check used.');
    return false;
  };

  const checkFeatureAccess = (featureId: string): boolean => {
    return userPermissions.includes(featureId);
  };

  /**
   * Check if the current user has access to a specific menu item.
   * Returns: true/false if DB permissions loaded, undefined if not loaded yet (fallback to hardcoded).
   */
  const hasMenuAccess = (menuId: string): boolean | undefined => {
    if (!menuPermissionsLoaded) return undefined; // Not loaded yet — caller should fall back
    return menuPermissions.has(menuId);
  };

  return {
    userPermissions,
    fetchUserPermissions,
    hasPermission,
    checkFeatureAccess,
    setUserPermissions,
    hasMenuAccess,
    menuPermissionsLoaded,
  };
};
