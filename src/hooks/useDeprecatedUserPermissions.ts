/**
 * @deprecated This hook is deprecated due to security vulnerabilities.
 * Use useSecurePermissions instead for server-validated permissions.
 * 
 * SECURITY ISSUES:
 * - Client-side role validation can be bypassed
 * - No audit logging for permission checks
 * - Susceptible to role manipulation attacks
 * 
 * Migration path:
 * Replace all imports of useUserPermissions with useSecurePermissions
 */

import { useSecurePermissions } from './useSecurePermissions';

console.warn('⚠️  DEPRECATED: useUserPermissions is deprecated. Use useSecurePermissions instead for secure role validation.');

export { useSecurePermissions as useUserPermissions };
export type { UserRole } from './useSecurePermissions';