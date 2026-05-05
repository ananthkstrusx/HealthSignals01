
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  email: string;
  role: string;
  fullName: string;
  firstName: string;
  lastName: string;
  displayName: string;
}

interface Consent {
  id: string;
  scope: 'full' | 'vitals_only' | 'notes_only' | 'limited_time' | 'clinical' | 'family' | 'research' | 'request';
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

export const useConsentData = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [medicalTeam, setMedicalTeam] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [consents, setConsents] = useState<Consent[]>([]);

  const fetchMedicalTeam = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching medical team...');
      
      // SECURITY FIX: Get medical team roles from user_roles table
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['physician', 'nurse', 'super_user', 'org_admin']);

      if (rolesError) {
        console.error('Error fetching medical team roles:', rolesError);
        setMedicalTeam([]);
        return;
      }

      const medicalStaffIds = (rolesData || [])
        .filter(r => r.user_id !== user.id)
        .map(r => r.user_id)
        .slice(0, 50); // Limit results

      if (medicalStaffIds.length === 0) {
        setMedicalTeam([]);
        return;
      }

      // Fetch profiles for these users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, contact_email, first_name, last_name')
        .in('id', medicalStaffIds);
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        setMedicalTeam([]);
        return;
      }

      const rolesMap = new Map((rolesData || []).map(r => [r.user_id, r.role]));
      
      // Transform data safely
      const formattedTeam = (profilesData || []).map(member => ({
        id: member.id,
        email: member.contact_email || '',
        role: rolesMap.get(member.id) || '',
        firstName: member.first_name || '',
        lastName: member.last_name || '',
        fullName: `${member.first_name || ''} ${member.last_name || ''}`.trim(),
        displayName: `${member.first_name || ''} ${member.last_name || ''} (${member.contact_email || ''})`.trim()
      }));
      
      console.log('Found medical team members:', formattedTeam.length);
      setMedicalTeam(formattedTeam);
      
    } catch (error) {
      console.error('Unexpected error fetching medical team:', error);
      setMedicalTeam([]);
      toast({
        title: 'Error',
        description: 'Failed to load medical team members',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchConsents = async () => {
    if (!user?.id) {
      return;
    }

    try {
      console.log('Fetching consents...');
      
      // Simple consent fetch without joins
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
          return consent; // Return consent without profile data
        }
      });
      
      const consentsWithProfiles = await Promise.all(profilePromises);
      setConsents(consentsWithProfiles);
      
    } catch (error) {
      console.error('Unexpected error fetching consents:', error);
      setConsents([]);
    }
  };

  const revokeConsent = async (consentId: string) => {
    if (!user?.id) {
      return;
    }

    try {
      const { error } = await supabase
        .from('patient_consents')
        .update({ 
          status: 'revoked',
          valid_until: new Date().toISOString()
        })
        .eq('id', consentId)
        .eq('patient_id', user.id); // Extra safety check
        
      if (error) {
        console.error('Error revoking consent:', error);
        throw error;
      }
      
      toast({
        title: 'Consent revoked',
        description: 'You have successfully revoked consent',
      });
      
      // Refresh consents
      fetchConsents();
      
    } catch (error: any) {
      console.error('Error revoking consent:', error);
      toast({
        title: 'Error revoking consent',
        description: 'Please try again',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    if (user) {
      fetchMedicalTeam();
      fetchConsents();
    }
  }, [user]);

  return {
    medicalTeam,
    loading,
    consents,
    fetchConsents,
    revokeConsent
  };
};
