/**
 * SECURITY FIX: Centralized feature access control
 * Replaces hardcoded email checks with proper role-based authorization
 */

import React from 'react';
import { useSecurePermissions } from './useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook for checking access to restricted/experimental features
 * Uses server-validated roles instead of client-side email checks
 */
export const useRestrictedFeatureAccess = () => {
  const { user } = useAuth();
  const { hasRole, isAdmin, loading } = useSecurePermissions(user?.id);

  // Check if user has access to restricted experimental features
  // SECURITY: Uses server-validated super_user role instead of hardcoded emails
  const hasRestrictedAccess = hasRole('super_user') || isAdmin();

  return {
    hasRestrictedAccess,
    loading,
    userId: user?.id,
    userEmail: user?.email
  };
};

/**
 * React component wrapper for restricted features
 * Shows access denied message for unauthorized users
 */
export const RestrictedFeatureWrapper: React.FC<{
  children: React.ReactNode;
  featureName?: string;
}> = ({ children, featureName = 'feature' }) => {
  const { hasRestrictedAccess, loading } = useRestrictedFeatureAccess();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasRestrictedAccess) {
    return (
      <div className="p-6 bg-muted rounded-lg border border-border">
        <h3 className="text-lg font-semibold mb-2">Access Restricted</h3>
        <p className="text-muted-foreground">
          You don't have permission to access this {featureName}. 
          Contact your administrator for access.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
