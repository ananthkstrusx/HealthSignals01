/**
 * CENTRALIZED ROLE TYPES
 * 
 * This file contains the authoritative TypeScript definitions for user roles.
 * These types MUST stay synchronized with the database enum `public.user_role`.
 * 
 * To verify sync with database, you can query:
 * SELECT enumlabel FROM pg_enum WHERE enumtypid = 'public.user_role'::regtype;
 * 
 * Or use the database function: SELECT get_valid_roles();
 * 
 * IMPORTANT: When adding/removing roles:
 * 1. Update the database enum via migration
 * 2. Update this TypeScript type
 * 3. Update roleMetadata below
 * 4. Update any role-specific logic (permissions, UI, etc.)
 */

/**
 * All valid user roles in the system
 * Synchronized with database enum: public.user_role
 */
export type UserRole = 
  | 'patient'
  | 'senior'
  | 'family_member'
  | 'nurse'
  | 'physician'
  | 'pa_admin'
  | 'org_admin'
  | 'super_user'
  | 'superuser'        // Alias for super_user (legacy)
  | 'ml_researcher'
  | 'trial_user'
  | 'medical_provider';

/**
 * Metadata about each role for UI display and validation
 */
export const roleMetadata: Record<UserRole, {
  label: string;
  description: string;
  category: 'admin' | 'medical' | 'patient' | 'research';
  hierarchyLevel: number;
}> = {
  patient: {
    label: 'Patient',
    description: 'Patient with basic access to their own data',
    category: 'patient',
    hierarchyLevel: 1
  },
  senior: {
    label: 'Senior',
    description: 'Senior patient with enhanced monitoring features',
    category: 'patient',
    hierarchyLevel: 1
  },
  family_member: {
    label: 'Family Member',
    description: 'Family member with monitoring access',
    category: 'patient',
    hierarchyLevel: 2
  },
  nurse: {
    label: 'Nurse',
    description: 'Clinical care provider',
    category: 'medical',
    hierarchyLevel: 3
  },
  physician: {
    label: 'Physician',
    description: 'Medical doctor with full clinical access',
    category: 'medical',
    hierarchyLevel: 4
  },
  pa_admin: {
    label: 'PA Admin',
    description: 'Physician assistant with administrative duties',
    category: 'medical',
    hierarchyLevel: 5
  },
  medical_provider: {
    label: 'Medical Provider',
    description: 'General medical provider access',
    category: 'medical',
    hierarchyLevel: 3
  },
  org_admin: {
    label: 'Organization Admin',
    description: 'Organization administrator',
    category: 'admin',
    hierarchyLevel: 6
  },
  super_user: {
    label: 'Super User',
    description: 'Full system access',
    category: 'admin',
    hierarchyLevel: 7
  },
  superuser: {
    label: 'Super User',
    description: 'Full system access (legacy alias)',
    category: 'admin',
    hierarchyLevel: 7
  },
  ml_researcher: {
    label: 'ML Researcher',
    description: 'Machine learning research access',
    category: 'research',
    hierarchyLevel: 5
  },
  trial_user: {
    label: 'Trial User',
    description: 'Trial period user with limited access',
    category: 'patient',
    hierarchyLevel: 1
  }
};

/**
 * Type guard to check if a string is a valid UserRole
 */
export function isValidUserRole(role: string): role is UserRole {
  return role in roleMetadata;
}

/**
 * Normalize role (handle legacy aliases)
 */
export function normalizeRole(role: UserRole): UserRole {
  return role === 'superuser' ? 'super_user' : role;
}

/**
 * Get all available roles as an array
 */
export function getAllRoles(): UserRole[] {
  return Object.keys(roleMetadata) as UserRole[];
}

/**
 * Get roles by category
 */
export function getRolesByCategory(category: 'admin' | 'medical' | 'patient' | 'research'): UserRole[] {
  return Object.entries(roleMetadata)
    .filter(([_, meta]) => meta.category === category)
    .map(([role, _]) => role as UserRole);
}

/**
 * Get role hierarchy level
 */
export function getRoleLevel(role: UserRole): number {
  return roleMetadata[role]?.hierarchyLevel || 0;
}

/**
 * Check if role1 has higher or equal privileges than role2
 */
export function hasEqualOrHigherPrivilege(role1: UserRole, role2: UserRole): boolean {
  return getRoleLevel(role1) >= getRoleLevel(role2);
}

/**
 * Admin roles that have elevated privileges
 */
export const ADMIN_ROLES: UserRole[] = ['super_user', 'superuser', 'org_admin'];

/**
 * Medical staff roles
 */
export const MEDICAL_ROLES: UserRole[] = ['physician', 'nurse', 'pa_admin', 'medical_provider'];

/**
 * Patient and family roles
 */
export const PATIENT_ROLES: UserRole[] = ['patient', 'senior', 'family_member', 'trial_user'];

/**
 * Check if role is an admin role
 */
export function isAdminRole(role: UserRole): boolean {
  return ADMIN_ROLES.includes(role);
}

/**
 * Check if role is a medical staff role
 */
export function isMedicalRole(role: UserRole): boolean {
  return MEDICAL_ROLES.includes(role);
}

/**
 * Check if role is a patient/family role
 */
export function isPatientRole(role: UserRole): boolean {
  return PATIENT_ROLES.includes(role);
}
