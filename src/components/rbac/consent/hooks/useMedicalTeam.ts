
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface TeamMember {
  id: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  fullName: string;
  displayName: string;
}

export const useMedicalTeam = () => {
  const { user } = useAuth();
  const [medicalTeam, setMedicalTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMedicalTeam = async () => {
    if (!user?.id) {
      setMedicalTeam([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching medical team members...');
      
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
        .slice(0, 50);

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
      
      // Transform data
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
      console.error('Error fetching medical team:', error);
      setMedicalTeam([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicalTeam();
  }, [user]);

  return {
    medicalTeam,
    loading,
    fetchMedicalTeam
  };
};
