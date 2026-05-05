/**
 * SECURITY FIX: Secure guard component that replaces client-side permission checks
 * with server-validated roles
 */

import React from 'react';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { type UserRole } from '@/hooks/useSecurePermissions';
import { UnauthorizedPage } from './UnauthorizedPage';

interface SecureGuardProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[];
  requireAuth?: boolean;
  fallback?: React.ReactNode;
}

/**
 * SECURITY FIX: Use server-validated permissions instead of client-side metadata
 */
export const SecureGuard: React.FC<SecureGuardProps> = ({ 
  children, 
  requiredRole, 
  requireAuth = true,
  fallback 
}) => {
  const { user, loading, permissionsLoading } = useAuth();
  const { hasRole, isAdmin } = useSecurePermissions(user?.id);

  // Show loading state while validating authentication or permissions
  if (loading || permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Check authentication requirement
  if (requireAuth && !user) {
    return fallback || <UnauthorizedPage message="Please log in to access this resource." />;
  }

  // Check role requirements using server-validated permissions
  if (requiredRole) {
    let hasRequiredRole = false;
    
    if (Array.isArray(requiredRole)) {
      hasRequiredRole = requiredRole.some(role => hasRole(role)) || isAdmin();
    } else {
      hasRequiredRole = hasRole(requiredRole) || isAdmin();
    }

    if (!hasRequiredRole) {
      return fallback || <UnauthorizedPage message="You don't have permission to access this resource." />;
    }
  }

  return <>{children}</>;
};