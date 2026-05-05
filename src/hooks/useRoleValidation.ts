import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
// SECURITY FIX: Removed secureLog import as it doesn't exist yet
import type { Database } from '@/integrations/supabase/types';

type UserRole = Database['public']['Enums']['user_role'];

/**
 * SECURITY FIX: Role validation hook that prevents client-side manipulation
 * Validates roles server-side and provides secure access control
 */
export const useRoleValidation = () => {
  const [isValidating, setIsValidating] = useState(false);

  // Validate user role against database
  const validateRole = async (userId: string, requiredRole: UserRole): Promise<boolean> => {
    if (!userId || !requiredRole) {
      console.warn('Missing userId or requiredRole for validation');
      return false;
    }

    setIsValidating(true);
    
    try {
      // SECURITY FIX: Use secure RPC instead of direct table query
      const { data, error } = await supabase.rpc('has_role', {
        p_user_id: userId,
        p_role: requiredRole
      });

      if (error) {
        console.error('Role validation failed', { error: error.message });
        return false;
      }

      const isValid = data === true;
      console.info('Role validation completed', { userId, requiredRole, isValid });
      return isValid;
      
    } catch (error) {
      console.error('Role validation error', { error });
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  // Validate admin access using secure database function
  const validateAdminAccess = async (userId: string): Promise<boolean> => {
    if (!userId) return false;
    
    setIsValidating(true);
    
    try {
      const { data, error } = await supabase.rpc('is_admin_secure');
      
      if (error) {
      console.error('Admin validation failed', { error: error.message });
      return false;
    }
    
    return data === true;
  } catch (error) {
    console.error('Admin validation error', { error });
    return false;
  } finally {
    setIsValidating(false);
  }
};

  // Validate medical provider access using secure database function
  const validateMedicalAccess = async (userId: string): Promise<boolean> => {
    if (!userId) return false;
    
    setIsValidating(true);
    
    try {
      const { data, error } = await supabase.rpc('is_medical_provider_secure');
      
      if (error) {
      console.error('Medical provider validation failed', { error: error.message });
      return false;
    }
    
    return data === true;
  } catch (error) {
    console.error('Medical provider validation error', { error });
    return false;
  } finally {
    setIsValidating(false);
  }
};

  return {
    validateRole,
    validateAdminAccess,
    validateMedicalAccess,
    isValidating
  };
};