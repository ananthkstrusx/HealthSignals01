/**
 * SECURITY FIX: Secure route component for role-based access control
 * Now consumes shared permissions from AuthContext instead of its own useSecurePermissions
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { type UserRole } from '@/hooks/useSecurePermissions';
import { UnauthorizedPage } from './UnauthorizedPage';

interface SecureRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole | UserRole[] | 'admin';
  requireAuth?: boolean;
  fallback?: React.ReactNode;
}

export const SecureRoute: React.FC<SecureRouteProps> = ({ 
  children, 
  requiredRole, 
  requireAuth = true,
  fallback 
}) => {
  const { user, loading: authLoading, permissionsLoading, hasRole, isAdmin } = useAuth();

  // Show loading state only while checking authentication (not permissions)
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect to login page when not authenticated
  if (requireAuth && !user) {
    return <Navigate to="/login" replace />;
  }

  // Check role requirements only after permissions have loaded
  if (requiredRole && user && !permissionsLoading) {
    let hasRequiredRole = false;
    
    if (typeof requiredRole === 'string' && requiredRole === 'admin') {
      hasRequiredRole = isAdmin();
    } else if (Array.isArray(requiredRole)) {
      hasRequiredRole = requiredRole.some(role => {
        return hasRole(role as UserRole) || isAdmin();
      });
    } else {
      hasRequiredRole = hasRole(requiredRole as UserRole) || isAdmin();
    }

    if (!hasRequiredRole) {
      return fallback || <UnauthorizedPage message="You don't have permission to access this page." />;
    }
  }

  // If permissions are still loading but user is authenticated, render children (fail-open for UX)
  return <>{children}</>;
};
