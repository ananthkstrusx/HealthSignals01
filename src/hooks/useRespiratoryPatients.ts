import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface RespiratoryPatient {
  id: string;
  user_id: string;
  patient_name: string;
  patient_id: string;
  date_of_birth: string | null;
  gender: string | null;
  medical_conditions: string[];
  smoking_history: string | null;
  respiratory_conditions: string[];
  created_at: string;
  updated_at: string;
}

export interface CreatePatientInput {
  patient_name: string;
  patient_id: string;
  date_of_birth?: string;
  gender?: string;
  medical_conditions?: string[];
  smoking_history?: string;
  respiratory_conditions?: string[];
}

export const useRespiratoryPatients = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: patients, isLoading, error } = useQuery({
    queryKey: ['respiratory-patients', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('respiratory_patients')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as RespiratoryPatient[];
    },
    enabled: !!user?.id
  });

  const createPatient = useMutation({
    mutationFn: async (input: CreatePatientInput) => {
      if (!user?.id) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('respiratory_patients')
        .insert({
          user_id: user.id,
          patient_name: input.patient_name,
          patient_id: input.patient_id,
          date_of_birth: input.date_of_birth || null,
          gender: input.gender || null,
          medical_conditions: input.medical_conditions || [],
          smoking_history: input.smoking_history || null,
          respiratory_conditions: input.respiratory_conditions || []
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['respiratory-patients'] });
      toast.success('Patient added successfully');
    },
    onError: (error) => {
      toast.error('Failed to add patient: ' + error.message);
    }
  });

  return {
    patients: patients || [],
    isLoading,
    error,
    createPatient
  };
};
