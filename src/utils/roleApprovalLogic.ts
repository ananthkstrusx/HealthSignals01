import { UserRole } from '@/types/roles';
import { getRoleLevel } from './roleHierarchy';

/**
 * Roles that require approval when being assigned
 * Threshold: roles at org_admin level (6) and above
 */
export const APPROVAL_THRESHOLD_LEVEL = 6;

/**
 * Determine if a role change requires approval based on hierarchy
 * Role changes to org_admin or super_user require approval
 */
export const requiresApproval = (
  currentUserRole: UserRole,
  targetRole: UserRole
): boolean => {
  const targetLevel = getRoleLevel(targetRole);
  const currentUserLevel = getRoleLevel(currentUserRole);
  
  // Super users don't need approval for any changes
  if (currentUserRole === 'super_user' || currentUserRole === 'superuser') {
    return false;
  }
  
  // Changes to org_admin or super_user require approval
  if (targetLevel >= APPROVAL_THRESHOLD_LEVEL) {
    return true;
  }
  
  // Changes by non-admins to roles higher than their level require approval
  if (targetLevel > currentUserLevel) {
    return true;
  }
  
  return false;
};

/**
 * Get approval requirement message
 */
export const getApprovalRequirementMessage = (targetRole: UserRole): string => {
  const targetLevel = getRoleLevel(targetRole);
  
  if (targetLevel >= APPROVAL_THRESHOLD_LEVEL) {
    return `Assigning the ${targetRole} role requires approval from a Super User. A request will be created for review.`;
  }
  
  return `This role change requires approval from a higher-privileged user. A request will be created for review.`;
};
