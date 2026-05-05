import { UserRole } from '@/types/roles';

/**
 * Role hierarchy levels - higher numbers = more privileges
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  patient: 1,
  senior: 1,
  trial_user: 1,
  family_member: 2,
  nurse: 3,
  medical_provider: 3,
  physician: 4,
  pa_admin: 5,
  ml_researcher: 5,
  org_admin: 6,
  super_user: 7,
  superuser: 7, // Alias for super_user
};

/**
 * Get the hierarchy level for a given role
 */
export const getRoleLevel = (role: UserRole): number => {
  return ROLE_HIERARCHY[role] || 0;
};

/**
 * Check if a user with currentRole can assign targetRole to another user
 */
export const canAssignRole = (currentRole: UserRole, targetRole: UserRole): boolean => {
  const currentLevel = getRoleLevel(currentRole);
  const targetLevel = getRoleLevel(targetRole);
  
  // Super users can assign any role
  if (currentRole === 'super_user' || currentRole === 'superuser') {
    return true;
  }
  
  // Users can only assign roles at or below their level
  return currentLevel >= targetLevel;
};

/**
 * Get all roles that a user can assign based on their current role
 */
export const getAssignableRoles = (currentRole: UserRole): UserRole[] => {
  const currentLevel = getRoleLevel(currentRole);
  
  return (Object.keys(ROLE_HIERARCHY) as UserRole[]).filter(role => {
    return getRoleLevel(role) <= currentLevel;
  });
};

/**
 * Get a human-readable description of why a role assignment was denied
 */
export const getRoleAssignmentDenialReason = (
  currentRole: UserRole,
  targetRole: UserRole
): string => {
  const currentLevel = getRoleLevel(currentRole);
  const targetLevel = getRoleLevel(targetRole);
  
  if (currentLevel < targetLevel) {
    return `Your role (${currentRole}) does not have sufficient privileges to assign the ${targetRole} role. Only users with ${targetRole} privileges or higher can assign this role.`;
  }
  
  return 'You do not have permission to assign this role.';
};

/**
 * Role hierarchy information for display purposes
 */
export const ROLE_HIERARCHY_INFO = [
  { level: 1, roles: ['patient', 'senior'], description: 'Basic access' },
  { level: 2, roles: ['family_member'], description: 'Family monitoring access' },
  { level: 3, roles: ['nurse'], description: 'Clinical care access' },
  { level: 4, roles: ['physician'], description: 'Medical management access' },
  { level: 5, roles: ['pa_admin'], description: 'Administrative assistant access' },
  { level: 6, roles: ['org_admin'], description: 'Organization administration' },
  { level: 7, roles: ['super_user', 'superuser'], description: 'Full system access' },
];
