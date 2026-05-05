
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ConsentWithProfile {
  id: string;
  scope: string;
  status: string;
  valid_from: string;
  valid_until?: string;
  granted_to_user_id: string;
  granted_to_profile?: {
    id: string;
    contact_email: string;
    first_name: string;
    last_name: string;
    role: string;
  };
}

export const useConsentList = () => {
  const { user } = useAuth();
  const [consents, setConsents] = useState<ConsentWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConsents = async () => {
    if (!user?.id) {
      setConsents([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching consents for user:', user.id);
      
      // Simple query for consents
      const { data: consentsData, error } = await supabase
        .from('patient_consents')
        .select('id, scope, status, valid_from, valid_until, granted_to_user_id')
        .eq('patient_id', user.id)
        .eq('status', 'active')
        .order('valid_from', { ascending: false });
      
      if (error) {
        console.error('Error fetching consents:', error);
        setConsents([]);
        return;
      }
      
      if (!consentsData || consentsData.length === 0) {
        console.log('No consents found');
        setConsents([]);
        return;
      }
      
      // SECURITY FIX: Fetch profiles and roles separately
      const profilePromises = consentsData.map(async (consent) => {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('id, contact_email, first_name, last_name')
            .eq('id', consent.granted_to_user_id)
            .single();

          if (!profile) {
            return consent;
          }

          // Fetch role from user_roles table
          const { data: roleData } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', consent.granted_to_user_id)
            .single();
          
          return {
            ...consent,
            granted_to_profile: {
              ...profile,
              role: roleData?.role || 'unknown'
            }
          };
        } catch (profileError) {
          console.warn('Could not fetch profile for consent:', consent.id);
          return consent;
        }
      });
      
      const consentsWithProfiles = await Promise.all(profilePromises);
      console.log('Fetched consents with profiles:', consentsWithProfiles.length);
      setConsents(consentsWithProfiles);
      
    } catch (error) {
      console.error('Unexpected error fetching consents:', error);
      setConsents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConsents();
  }, [user]);

  return {
    consents,
    loading,
    fetchConsents
  };
};
