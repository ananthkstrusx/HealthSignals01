
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface MedicalTeamMember {
  id: string;
  name: string;
  specialty: string;
  role: string;
  email?: string;
  phone?: string;
  region?: string;
  country?: string;
  state?: string;
  city?: string;
  street_address?: string;
  apartment_unit?: string;
  postal_code?: string;
  availability?: string;
  image_url?: string;
  is_online: boolean;
  organization_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  qualifications?: string;
  date_of_birth?: string;
  gender?: string;
  medical_license_number?: string;
  license_expiry_date?: string;
  license_state?: string;
  board_certifications?: string[];
  years_of_experience?: number;
  languages_spoken?: string[];
  biography?: string;
  education?: string;
}

export interface CreateMedicalTeamMember {
  name: string;
  specialty: string;
  role: string;
  email?: string;
  phone?: string;
  region?: string;
  country?: string;
  state?: string;
  city?: string;
  street_address?: string;
  apartment_unit?: string;
  postal_code?: string;
  availability?: string;
  image_url?: string;
  is_online?: boolean;
  qualifications?: string;
  date_of_birth?: string;
  gender?: string;
  medical_license_number?: string;
  license_expiry_date?: string;
  license_state?: string;
  board_certifications?: string[];
  years_of_experience?: number;
  languages_spoken?: string[];
  biography?: string;
  education?: string;
}

export interface MedicalTeamOrganizationUser {
  id: string;
  medical_team_member_id: string;
  organization_id: string;
  user_id?: string;
  role: string;
  status: string;
  invited_by?: string;
  invited_at: string;
  activated_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PatientAssignment {
  id: string;
  medical_team_member_id: string;
  patient_id: string;
  organization_id: string;
  assigned_by?: string;
  assigned_at: string;
  status: string;
  specialty_focus?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const useMedicalTeams = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [teams, setTeams] = useState<MedicalTeamMember[]>([]);
  const [organizationUsers, setOrganizationUsers] = useState<MedicalTeamOrganizationUser[]>([]);
  const [patientAssignments, setPatientAssignments] = useState<PatientAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTeams = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      // SECURITY FIX: Get user's organization and role from proper tables
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      // Fetch role from user_roles table
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      let query = supabase.from('medical_teams').select('*');
      
      // Filter by organization for non-super users
      if (roleData?.role !== 'super_user' && profile?.organization_id) {
        query = query.eq('organization_id', profile.organization_id);
      }

      const { data, error: fetchError } = await query.order('name');

      if (fetchError) throw fetchError;

      setTeams(data || []);
    } catch (err) {
      console.error('Error fetching medical teams:', err);
      setError('Failed to load medical teams');
      toast({
        title: 'Error',
        description: 'Failed to load medical teams',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const fetchOrganizationUsers = useCallback(async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) return;

      const { data, error } = await supabase
        .from('medical_team_organization_users')
        .select('*')
        .eq('organization_id', profile.organization_id);

      if (error) throw error;
      setOrganizationUsers(data || []);
    } catch (err) {
      console.error('Error fetching organization users:', err);
    }
  }, [user]);

  const fetchPatientAssignments = useCallback(async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) return;

      const { data, error } = await supabase
        .from('medical_team_patient_assignments')
        .select('*')
        .eq('organization_id', profile.organization_id);

      if (error) throw error;
      setPatientAssignments(data || []);
    } catch (err) {
      console.error('Error fetching patient assignments:', err);
    }
  }, [user]);

  const createTeamMember = useCallback(async (memberData: CreateMedicalTeamMember) => {
    if (!user) throw new Error('User not authenticated');

    try {
      // Get user's organization
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      const { data, error } = await supabase
        .from('medical_teams')
        .insert({
          ...memberData,
          organization_id: profile?.organization_id,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setTeams(prev => [...prev, data]);
      toast({
        title: 'Success',
        description: 'Medical team member added successfully',
      });

      return data;
    } catch (err) {
      console.error('Error creating team member:', err);
      toast({
        title: 'Error',
        description: 'Failed to add team member',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast]);

  const updateTeamMember = useCallback(async (id: string, updates: Partial<CreateMedicalTeamMember>) => {
    try {
      const { data, error } = await supabase
        .from('medical_teams')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setTeams(prev => prev.map(team => team.id === id ? data : team));
      toast({
        title: 'Success',
        description: 'Team member updated successfully',
      });

      return data;
    } catch (err) {
      console.error('Error updating team member:', err);
      toast({
        title: 'Error',
        description: 'Failed to update team member',
        variant: 'destructive',
      });
      throw err;
    }
  }, [toast]);

  const deleteTeamMember = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('medical_teams')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTeams(prev => prev.filter(team => team.id !== id));
      toast({
        title: 'Success',
        description: 'Team member removed successfully',
      });
    } catch (err) {
      console.error('Error deleting team member:', err);
      toast({
        title: 'Error',
        description: 'Failed to remove team member',
        variant: 'destructive',
      });
      throw err;
    }
  }, [toast]);

  const bulkUploadTeams = useCallback(async (membersData: CreateMedicalTeamMember[]) => {
    if (!user) throw new Error('User not authenticated');

    try {
      // Get user's organization
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      const membersWithOrgAndUser = membersData.map(member => ({
        ...member,
        organization_id: profile?.organization_id,
        created_by: user.id,
      }));

      const { data, error } = await supabase
        .from('medical_teams')
        .insert(membersWithOrgAndUser)
        .select();

      if (error) throw error;

      setTeams(prev => [...prev, ...data]);
      toast({
        title: 'Success',
        description: `Successfully uploaded ${data.length} team members`,
      });

      return data;
    } catch (err) {
      console.error('Error bulk uploading teams:', err);
      toast({
        title: 'Error',
        description: 'Failed to upload team members',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast]);

  const assignPatientToTeamMember = useCallback(async (
    medicalTeamMemberId: string,
    patientId: string,
    specialtyFocus?: string,
    notes?: string
  ) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) throw new Error('Organization not found');

      const { data, error } = await supabase
        .from('medical_team_patient_assignments')
        .insert({
          medical_team_member_id: medicalTeamMemberId,
          patient_id: patientId,
          organization_id: profile.organization_id,
          assigned_by: user.id,
          specialty_focus: specialtyFocus,
          notes: notes,
        })
        .select()
        .single();

      if (error) throw error;

      setPatientAssignments(prev => [...prev, data]);
      toast({
        title: 'Success',
        description: 'Patient assigned to medical team member successfully',
      });

      return data;
    } catch (err) {
      console.error('Error assigning patient:', err);
      toast({
        title: 'Error',
        description: 'Failed to assign patient',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast]);

  const removePatientAssignment = useCallback(async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('medical_team_patient_assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;

      setPatientAssignments(prev => prev.filter(assignment => assignment.id !== assignmentId));
      toast({
        title: 'Success',
        description: 'Patient assignment removed successfully',
      });
    } catch (err) {
      console.error('Error removing patient assignment:', err);
      toast({
        title: 'Error',
        description: 'Failed to remove patient assignment',
        variant: 'destructive',
      });
      throw err;
    }
  }, [toast]);

  useEffect(() => {
    fetchTeams();
    fetchOrganizationUsers();
    fetchPatientAssignments();
  }, [fetchTeams, fetchOrganizationUsers, fetchPatientAssignments]);

  return {
    teams,
    organizationUsers,
    patientAssignments,
    loading,
    error,
    createTeamMember,
    updateTeamMember,
    deleteTeamMember,
    bulkUploadTeams,
    assignPatientToTeamMember,
    removePatientAssignment,
    refetch: fetchTeams,
  };
};
