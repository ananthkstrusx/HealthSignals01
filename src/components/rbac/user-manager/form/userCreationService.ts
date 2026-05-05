
import { supabase } from '@/integrations/supabase/client';
import { UserFormData } from './formValidation';
import { secureLog } from '@/utils/secureLogger';

export const createUserViaEdgeFunction = async (userData: UserFormData) => {
  try {
    secureLog.info('Creating user with data:', {
      contact_email: userData.contact_email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      role: userData.role,
      organization_id: userData.organization_id
    });

    const { data, error } = await supabase.functions.invoke('create_user', {
      body: {
        email: userData.contact_email,
        firstName: userData.first_name,
        lastName: userData.last_name,
        role: userData.role,
        organizationId: userData.organization_id || null
      }
    });

    if (error) {
      secureLog.error('Edge function error', { errorType: error?.name });
      throw error;
    }

    if (!data) {
      throw new Error('No response data from edge function');
    }

    return data;
  } catch (error) {
    secureLog.error('Error creating user:', error);
    // Provide more specific error message
    if (error && typeof error === 'object' && 'message' in error) {
      throw new Error(String(error.message));
    }
    throw new Error('Failed to create user. Please try again.');
  }
};

export const checkForDuplicateUser = async (email: string) => {
  // SECURITY FIX: Use secure RPC to prevent user enumeration
  const { data: emailExists, error: checkError } = await supabase
    .rpc('email_exists_secure', { p_email: email });

  if (checkError) {
    secureLog.error('Error checking for existing user', { errorType: checkError.code });
    throw checkError;
  }

  return emailExists ? { exists: true } : null;
};
