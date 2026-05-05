import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to continuously validate AAL (Authentication Assurance Level)
 * Ensures admins maintain aal2 (MFA) throughout their session
 */
export const useAALValidation = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentAAL, setCurrentAAL] = useState<'aal1' | 'aal2' | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    if (!user) {
      setCurrentAAL(null);
      return;
    }

    checkAAL();

    // Check AAL periodically (every 5 minutes)
    const interval = setInterval(checkAAL, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  const checkAAL = async () => {
    if (!user) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const aal = (session?.user as any)?.aal || 'aal1';
      setCurrentAAL(aal as 'aal1' | 'aal2');
    } catch (error) {
      console.error('Error checking AAL:', error);
    }
  };

  /**
   * Verify AAL before performing a sensitive operation
   * @param requiredAAL - Required AAL level ('aal2' for MFA)
   * @param redirectOnFail - Whether to redirect to MFA setup on failure
   * @returns Promise<boolean> - true if AAL is sufficient
   */
  const verifyAAL = async (
    requiredAAL: 'aal1' | 'aal2' = 'aal2',
    redirectOnFail = true
  ): Promise<boolean> => {
    setIsValidating(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const aal = (session?.user as any)?.aal || 'aal1';
      setCurrentAAL(aal as 'aal1' | 'aal2');

      if (requiredAAL === 'aal2' && aal !== 'aal2') {
        if (redirectOnFail) {
          // Store current path for redirect after MFA
          sessionStorage.setItem('mfa_redirect', window.location.pathname);
          navigate('/mfa-required');
        }
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error verifying AAL:', error);
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  /**
   * Check if current AAL meets requirement without redirecting
   */
  const hasRequiredAAL = (requiredAAL: 'aal1' | 'aal2' = 'aal2'): boolean => {
    if (!currentAAL) return false;
    if (requiredAAL === 'aal1') return true;
    return currentAAL === 'aal2';
  };

  return {
    currentAAL,
    isValidating,
    verifyAAL,
    hasRequiredAAL,
    checkAAL
  };
};
