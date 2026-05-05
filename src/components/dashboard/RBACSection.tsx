/**
 * RBAC Section Wrapper Component
 * Renders children only if user has appropriate role access
 */

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions, type UserRole } from '@/hooks/useSecurePermissions';

type AllowedRole = UserRole | '*';

interface RBACSectionProps {
  sectionId: string;
  allowedRoles?: AllowedRole[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}

/**
 * Wraps content to only display if user has required role access
 * Use allowedRoles=['*'] to show to all authenticated users
 */
export const RBACSection: React.FC<RBACSectionProps> = ({
  sectionId,
  allowedRoles = ['*'],
  children,
  fallback = null,
  className,
}) => {
  const { user } = useAuth();
  const { roles, loading } = useSecurePermissions(user?.id);

  // Still loading - show nothing or loading state
  if (loading) {
    return null;
  }

  // Not authenticated
  if (!user) {
    return <>{fallback}</>;
  }

  // Allow all authenticated users
  if (allowedRoles.includes('*')) {
    return <div className={className} data-section-id={sectionId}>{children}</div>;
  }

  // Super users always have access
  if (roles.includes('super_user')) {
    return <div className={className} data-section-id={sectionId}>{children}</div>;
  }

  // Check if user has any of the allowed roles
  const hasAccess = allowedRoles.some(role => 
    role !== '*' && roles.includes(role)
  );

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <div className={className} data-section-id={sectionId}>{children}</div>;
};

export default RBACSection;
