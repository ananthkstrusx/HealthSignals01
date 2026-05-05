/**
 * SECURITY FIX: Server-Side Access Control for Proprietary rPPG Formulas
 * Access control now validated through database with audit logging
 * 
 * @deprecated Client-side email checks removed for security
 * Use useProprietaryAccess hook for server-validated access control
 */

import { supabase } from '@/integrations/supabase/client';

export type AccessLevel = 'full' | 'basic' | 'none';

/**
 * SECURITY: Fetch access level from database (server-side validation)
 * Replaces client-side email checking
 */
export async function getProprietaryAccessLevel(userId?: string): Promise<AccessLevel> {
  if (!userId) return 'none';

  // Validate userId is actually a UUID, not an email
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(userId)) {
    console.warn('Invalid UUID format for access check, returning basic access');
    return 'basic';
  }

  try {
    // Call server-side function for secure validation
    const { data, error } = await supabase
      .rpc('has_proprietary_rppg_access', { p_user_id: userId });

    if (error) {
      console.error('Error checking proprietary access:', error);
      return 'basic'; // Fail-safe to basic access
    }

    return (data as AccessLevel) || 'basic';
  } catch (error) {
    console.error('Error in getProprietaryAccessLevel:', error);
    return 'basic';
  }
}

/**
 * SECURITY: Log proprietary formula access for audit trail
 */
export async function logProprietaryAccess(
  operation: string,
  formulaType?: string
): Promise<void> {
  try {
    const { error } = await supabase
      .rpc('log_proprietary_rppg_access', {
        p_operation: operation,
        p_formula_type: formulaType
      });

    if (error) {
      console.error('Error logging proprietary access:', error);
    }
  } catch (error) {
    console.error('Error in logProprietaryAccess:', error);
  }
}

/**
 * SECURITY: Check if user has full access to proprietary formulas
 */
export async function hasProprietaryAccess(userId?: string): Promise<boolean> {
  const level = await getProprietaryAccessLevel(userId);
  return level === 'full';
}

/**
 * SECURITY: Validate and log formula access
 */
export async function validateFormulaAccess(
  userId: string,
  operation: string,
  formulaType?: string
): Promise<boolean> {
  const hasAccess = await hasProprietaryAccess(userId);
  
  if (!hasAccess) {
    console.warn(
      `🔒 Proprietary formula access denied for ${operation}. ` +
      `Contact your administrator for access.`
    );
  }
  
  // Log all access attempts for security audit
  await logProprietaryAccess(operation, formulaType);
  
  return hasAccess;
}

/**
 * SECURITY: Wrapper for proprietary calculations with audit logging
 * Executes proprietary function if user has access, otherwise uses fallback
 */
export async function withAccessControl<T>(
  proprietaryFn: () => T | Promise<T>,
  fallbackFn: () => T | Promise<T>,
  userId?: string,
  operationName?: string
): Promise<T> {
  if (!userId) {
    return fallbackFn();
  }

  const hasAccess = await validateFormulaAccess(
    userId,
    operationName || 'calculation'
  );

  if (hasAccess) {
    return proprietaryFn();
  }
  
  return fallbackFn();
}
