import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { CreateThresholdFormData } from '../components/types';

export const useCreateThreshold = (onSuccess: () => void) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // SECURITY FIX: Use server-validated permissions
  const { isMedicalProvider, isAdmin } = useSecurePermissions(user?.id);
  const isHealthProvider = isMedicalProvider() || isAdmin();

  const fetchPatients = async () => {
    try {
      console.log('Fetching patients...');
      
      const allPatients = [];

      // SECURITY FIX: Get patients from user_roles table only
      const { data: userRoleData, error: userRoleError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['patient', 'superuser']);

      if (userRoleError) {
        console.error('Error fetching user roles:', userRoleError);
      } else if (userRoleData && userRoleData.length > 0) {
        // Get profile data for users with patient or superuser role
        const userIds = userRoleData.map(ur => ur.user_id);
        const { data: userRoleProfiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, date_of_birth, gender')
          .in('id', userIds)
          .order('last_name');

        if (profilesError) {
          console.error('Error fetching profiles for user roles:', profilesError);
        } else if (userRoleProfiles) {
          const rolesMap = new Map(userRoleData.map(r => [r.user_id, r.role]));
          // Add role field to these profiles
          const profilesWithRole = userRoleProfiles.map(profile => ({
            ...profile,
            role: rolesMap.get(profile.id) || 'patient'
          }));
          allPatients.push(...profilesWithRole);
        }
      }

      // Remove duplicates based on id
      const uniquePatients = allPatients.filter((patient, index, self) => 
        index === self.findIndex(p => p.id === patient.id)
      );

      console.log('Found patients:', uniquePatients);
      setPatients(uniquePatients || []);
      
      if (uniquePatients.length === 0) {
        toast({
          title: 'No Patients Found',
          description: 'No users with patient or superuser role were found in the system.',
          variant: 'destructive'
        });
      }
    } catch (error: any) {
      console.error('Error fetching patients:', error);
      toast({
        title: 'Error',
        description: 'Failed to load patients',
        variant: 'destructive'
      });
    }
  };

  const submitThreshold = async (formData: CreateThresholdFormData) => {
    if (!user || !isHealthProvider) {
      toast({
        title: 'Access Denied',
        description: 'Only healthcare providers can create medical thresholds',
        variant: 'destructive'
      });
      return false;
    }

    if (!selectedPatient) {
      toast({
        title: 'Error',
        description: 'Please select a patient',
        variant: 'destructive'
      });
      return false;
    }

    setLoading(true);
    try {
      // Calculate patient's age
      const patientAge = selectedPatient.date_of_birth 
        ? new Date().getFullYear() - new Date(selectedPatient.date_of_birth).getFullYear()
        : null;

      // Get patient's active diagnoses
      const { data: diagnoses } = await supabase
        .from('diagnoses')
        .select('icd_code, diagnosis_id')
        .eq('user_id', formData.patient_id)
        .eq('status', 'Active');

      const diagnosisCodes = diagnoses?.map(d => d.icd_code || d.diagnosis_id).filter(Boolean) || [];

      const needsApproval = !isAdmin();

      const { error } = await supabase
        .from('medical_thresholds')
        .insert({
          user_id: formData.patient_id,
          parameter_type: formData.parameter_type,
          parameter_name: formData.parameter_name,
          min_value: formData.min_value ? parseFloat(formData.min_value) : null,
          max_value: formData.max_value ? parseFloat(formData.max_value) : null,
          unit: formData.unit || null,
          age_range_min: patientAge,
          age_range_max: patientAge,
          gender: selectedPatient.gender || 'other',
          diagnosis_codes: diagnosisCodes,
          notes: formData.notes || null,
          created_by: user.id,
          approval_status: needsApproval ? 'pending' : 'approved',
          approved_by: needsApproval ? null : user.id,
          approved_at: needsApproval ? null : new Date().toISOString(),
          is_active: !needsApproval
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: needsApproval 
          ? 'Medical threshold created and submitted for physician approval'
          : 'Medical threshold created successfully and is now active'
      });

      onSuccess();
      return true;
    } catch (error: any) {
      console.error('Error creating threshold:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    patients,
    selectedPatient,
    setSelectedPatient,
    loading,
    isHealthProvider,
    fetchPatients,
    submitThreshold
  };
};
