import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface WoundPatient {
  id: string;
  user_id: string;
  full_name: string;
  age: number | null;
  sex: string | null;
  mrn: string | null;
  comorbidities: Record<string, boolean>;
  risk_scores: Record<string, number>;
  created_at: string;
  updated_at: string;
  // Computed fields from joins
  lastSession?: string;
  activeWounds?: number;
  riskLevel?: 'high' | 'medium' | 'low';
}

export interface AddPatientData {
  full_name: string;
  age?: number;
  sex?: string;
  mrn?: string;
  comorbidities: {
    diabetes: boolean;
    pad: boolean;
    neuropathy: boolean;
    immunocompromised: boolean;
  };
}

export const useWoundPatients = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const patientsQuery = useQuery({
    queryKey: ['wound-patients', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Fetch patients with their latest session and active wound count
      const { data: patients, error } = await supabase
        .from('wound_patients')
        .select(`
          *,
          wound_sessions (
            id,
            session_timestamp,
            wound_ai_results (
              infection_risk_score
            )
          )
        `)
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      // Process patients to add computed fields
      return (patients || []).map((patient: any) => {
        const sessions = patient.wound_sessions || [];
        const latestSession = sessions.sort((a: any, b: any) => 
          new Date(b.session_timestamp).getTime() - new Date(a.session_timestamp).getTime()
        )[0];

        // Calculate risk level based on comorbidities and infection risk
        let riskLevel: 'high' | 'medium' | 'low' = 'low';
        const comorbidities = patient.comorbidities || {};
        const comorbidityCount = Object.values(comorbidities).filter(Boolean).length;
        
        if (comorbidityCount >= 2 || comorbidities.diabetes && comorbidities.pad) {
          riskLevel = 'high';
        } else if (comorbidityCount >= 1) {
          riskLevel = 'medium';
        }

        return {
          ...patient,
          lastSession: latestSession?.session_timestamp?.split('T')[0] || null,
          activeWounds: sessions.length,
          riskLevel,
        };
      });
    },
    enabled: !!user?.id,
  });

  const addPatientMutation = useMutation({
    mutationFn: async (data: AddPatientData) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { data: patient, error } = await supabase
        .from('wound_patients')
        .insert({
          user_id: user.id,
          full_name: data.full_name,
          age: data.age || null,
          sex: data.sex || null,
          mrn: data.mrn || null,
          comorbidities: data.comorbidities,
          risk_scores: {},
        })
        .select()
        .single();

      if (error) throw error;
      return patient;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wound-patients'] });
      toast({
        title: 'Patient added successfully',
        description: 'The patient has been added to the system.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to add patient',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    patients: patientsQuery.data || [],
    isLoading: patientsQuery.isLoading,
    error: patientsQuery.error,
    addPatient: addPatientMutation.mutateAsync,
    isAdding: addPatientMutation.isPending,
    refetch: patientsQuery.refetch,
  };
};
