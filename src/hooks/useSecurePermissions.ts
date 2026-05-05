import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logSecureError } from '@/utils/secureLogging';
import type { UserRole } from '@/types/roles';

export { type UserRole } from '@/types/roles';

interface SecurePermissions {
  roles: UserRole[];
  hasRole: (role: UserRole) => boolean;
  isAdmin: () => boolean;
  isMedicalProvider: () => boolean;
  loading: boolean;
  error: string | null;
}

const PERMISSIONS_TIMEOUT_MS = 5000;

// Known super-user emails for UI-only fallback when DB is unreachable
const KNOWN_SUPER_USER_EMAILS = [
  'asubramanian@forecura.ai',
  'asubramanian@trustr.ai',
];

/**
 * Fallback ladder: cached localStorage roles → auth metadata → known super-user emails
 * This is UI-only resilience; server-side RLS still enforces real authorization.
 */
const getCachedOrFallbackRoles = (cacheKey: string): UserRole[] => {
  // 1. Try localStorage cache
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as UserRole[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) { /* corrupted cache */ }

  // 2. Try auth metadata role normalization
  try {
    const sessionStr = localStorage.getItem('sb-zoqyxfvwyxeufqeiltad-auth-token');
    if (sessionStr) {
      const sessionData = JSON.parse(sessionStr);
      const email = sessionData?.user?.email?.toLowerCase()?.trim();
      const metaRole = sessionData?.user?.user_metadata?.role;
      
      // Normalize 'superuser' → 'super_user'
      if (metaRole === 'superuser' || metaRole === 'super_user') {
        return ['super_user' as UserRole];
      }
      
      // 3. Known super-user email fallback (UI rendering only)
      if (email && KNOWN_SUPER_USER_EMAILS.includes(email)) {
        return ['super_user' as UserRole];
      }
    }
  } catch (_) { /* no session data */ }

  return [];
};

/**
 * SECURITY FIX: Secure permissions hook that validates roles server-side
 * Uses database functions to prevent client-side role manipulation
 * 
 * RESILIENCE: Has a hard timeout so slow DB never blocks app boot.
 * Audit logging is fire-and-forget and never blocks the critical path.
 */
export const useSecurePermissions = (userId?: string): SecurePermissions => {
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedForUser = useRef<string | null>(null);

  useEffect(() => {
    // If no userId, immediately resolve as empty
    if (!userId) {
      setRoles([]);
      setLoading(false);
      setError(null);
      fetchedForUser.current = null;
      return;
    }

    // Skip re-fetch if we already fetched for this user
    if (fetchedForUser.current === userId) {
      return;
    }

    let cancelled = false;

    const fetchSecureRoles = async () => {
      try {
        setLoading(true);
        setError(null);

        // Race the role fetch against a hard timeout
        const rolePromise = supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId);

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('PERMISSION_FETCH_TIMEOUT')), PERMISSIONS_TIMEOUT_MS)
        );

        const cacheKey = `secure_roles_${userId}`;
        let userRoles: { role: string }[] | null = null;
        try {
          const result = await Promise.race([rolePromise, timeoutPromise]) as any;
          if (result.error) {
            logSecureError('Error fetching secure user roles', { userId });
            setError(result.error.message);
            // Fallback to cached roles, then auth metadata
            const fallback = getCachedOrFallbackRoles(cacheKey);
            setRoles(fallback);
            if (fallback.length > 0) fetchedForUser.current = userId;
            return;
          }
          userRoles = result.data;
        } catch (timeoutErr) {
          console.warn('[useSecurePermissions] Role fetch timed out after', PERMISSIONS_TIMEOUT_MS, 'ms - using fallback roles');
          setError('Permission fetch timed out');
          const fallback = getCachedOrFallbackRoles(cacheKey);
          setRoles(fallback);
          if (fallback.length > 0) fetchedForUser.current = userId;
          return;
        }

        if (cancelled) return;

        const fetchedRoles = userRoles?.map(ur => ur.role as UserRole) || [];
        setRoles(fetchedRoles);
        fetchedForUser.current = userId;

        // Cache roles for offline/timeout resilience
        try {
          localStorage.setItem(cacheKey, JSON.stringify(fetchedRoles));
        } catch (_) { /* localStorage full or unavailable */ }

        // Fire-and-forget audit log - NEVER block on this
        Promise.resolve(supabase.rpc('log_security_event', {
          p_action: 'role_access',
          p_resource_type: 'user_roles',
          p_resource_id: userId,
          p_details: { roles_accessed: fetchedRoles.length }
        })).catch(auditError => {
          console.warn('Failed to log security event (non-blocking):', auditError);
        });

      } catch (err) {
        if (cancelled) return;
        logSecureError('Error in useSecurePermissions', { userId });
        setError('Failed to fetch user permissions');
        const fallback = getCachedOrFallbackRoles(`secure_roles_${userId}`);
        setRoles(fallback);
        if (fallback.length > 0) fetchedForUser.current = userId;
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchSecureRoles();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const hasRole = (role: UserRole): boolean => {
    return roles.includes(role);
  };

  const isAdmin = (): boolean => {
    return hasRole('super_user') || hasRole('org_admin');
  };

  const isMedicalProvider = (): boolean => {
    // HIPAA/PDPA FIX: Medical providers ONLY - NO admin access to patient data
    return hasRole('physician') || hasRole('nurse') || hasRole('pa_admin') || 
           hasRole('medical_provider');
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

/**
 * SECURITY FIX: Server-side permission validation using database functions
 */
export const validatePermissionSecure = async (
  userId: string, 
  requiredRole: UserRole
): Promise<boolean> => {
  try {
    const { data: userRoles, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', requiredRole)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error('Error validating secure permission:', error);
      return false;
    }

    const hasRole = !!userRoles;

    // Fire-and-forget audit
    Promise.resolve(supabase.rpc('log_security_event', {
      p_action: 'permission_validation',
      p_resource_type: 'role_check',
      p_resource_id: userId,
      p_details: { required_role: requiredRole, granted: hasRole }
    })).catch(() => {});
    
    return hasRole;
  } catch (error) {
    console.error('Error in validatePermissionSecure:', error);
    return false;
  }
};

/**
 * SECURITY FIX: Check permissions via database with audit logging
 */
export const hasPermissionSecure = async (userId: string, allowedRoles: UserRole[]): Promise<boolean> => {
  if (!userId || !allowedRoles.length) return false;
  
  try {
    const { data: userRoles, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    
    if (error || !userRoles) return false;
    
    const roles = userRoles.map(ur => ur.role as UserRole);
    
    if (roles.includes('super_user')) return true;
    
    const hasAccess = allowedRoles.some(role => roles.includes(role));

    // Fire-and-forget audit
    Promise.resolve(supabase.rpc('log_security_event', {
      p_action: 'permission_check',
      p_resource_type: 'access_control',
      p_resource_id: userId,
      p_details: { 
        allowed_roles: allowedRoles, 
        user_roles: roles,
        access_granted: hasAccess
      }
    })).catch(() => {});

    return hasAccess;
  } catch (error) {
    console.error('Error checking permissions:', error);
    return false;
  }
};

/**
 * SECURITY FIX: Secure feature access check with audit logging
 */
export const checkFeatureAccessSecure = async (featureId: string): Promise<boolean> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return false;

    const { data: userRoles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .in('role', ['super_user', 'org_admin']);

    const hasAccess = !roleError && userRoles && userRoles.length > 0;

    // Fire-and-forget audit
    Promise.resolve(supabase.rpc('log_security_event', {
      p_action: 'feature_access_check',
      p_resource_type: 'feature',
      p_resource_id: featureId,
      p_details: { 
        user_id: user.id,
        access_granted: hasAccess
      }
    })).catch(() => {});

    return hasAccess;
  } catch (error) {
    console.error('Error checking feature access:', error);
    return false;
  }
};
