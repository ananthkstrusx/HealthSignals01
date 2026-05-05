/**
 * Server-side MFA/AAL validation helpers
 * 
 * Use these functions in edge functions to enforce AAL2 (MFA) requirements
 * for sensitive operations performed by administrators.
 */

import { createClient, SupabaseClient, User } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

export interface AALValidationResult {
  valid: boolean;
  user?: User;
  aal?: string;
  error?: string;
  code?: string;
}

/**
 * Require AAL2 (MFA) for the current request
 * 
 * @param req - The incoming request
 * @param supabaseClient - Initialized Supabase client
 * @returns AALValidationResult with validation status
 */
export async function requireAAL2(
  req: Request,
  supabaseClient: SupabaseClient
): Promise<AALValidationResult> {
  try {
    // Get user from session
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      return {
        valid: false,
        error: 'Unauthorized - authentication required',
        code: 'UNAUTHORIZED'
      };
    }

    // Check AAL from user object
    const aal = user.aal || 'aal1';
    
    if (aal !== 'aal2') {
      return {
        valid: false,
        user,
        aal,
        error: 'MFA verification required - please complete two-factor authentication',
        code: 'MFA_REQUIRED'
      };
    }

    return {
      valid: true,
      user,
      aal: 'aal2'
    };
  } catch (error) {
    console.error('AAL validation error:', error);
    return {
      valid: false,
      error: 'Internal server error during MFA validation',
      code: 'INTERNAL_ERROR'
    };
  }
}

/**
 * Check if user's role requires MFA
 * 
 * @param supabaseClient - Initialized Supabase client
 * @param userId - User ID to check
 * @returns Promise<boolean> - true if role requires MFA
 */
export async function roleRequiresMFA(
  supabaseClient: SupabaseClient,
  userId: string
): Promise<boolean> {
  try {
    const { data: roles, error } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    if (error || !roles) {
      return false;
    }

    // These roles require MFA
    const mfaRequiredRoles = ['super_user', 'org_admin', 'pa_admin'];
    
    return roles.some(r => mfaRequiredRoles.includes(r.role));
  } catch (error) {
    console.error('Error checking role MFA requirement:', error);
    return false;
  }
}

/**
 * Validate AAL for admin operations
 * Checks both AAL level and role requirement
 * 
 * @param req - The incoming request
 * @param supabaseClient - Initialized Supabase client
 * @returns AALValidationResult with validation status
 */
export async function requireAdminAAL2(
  req: Request,
  supabaseClient: SupabaseClient
): Promise<AALValidationResult> {
  // First check AAL
  const aalResult = await requireAAL2(req, supabaseClient);
  
  if (!aalResult.valid) {
    return aalResult;
  }

  // Then verify user has admin role
  const requiresMFA = await roleRequiresMFA(supabaseClient, aalResult.user!.id);
  
  if (!requiresMFA) {
    return {
      valid: false,
      error: 'Insufficient privileges',
      code: 'FORBIDDEN'
    };
  }

  return aalResult;
}

/**
 * Create error response for AAL validation failures
 */
export function createAALErrorResponse(result: AALValidationResult): Response {
  const status = result.code === 'UNAUTHORIZED' ? 401 : 403;
  
  return new Response(
    JSON.stringify({
      error: result.error,
      code: result.code,
      aal: result.aal
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}
