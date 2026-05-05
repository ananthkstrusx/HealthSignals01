import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SeniorMedication {
  id: string;
  senior_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  scheduled_time: string;
  prescribed_by: string;
  prescribed_by_name?: string;
  start_date: string;
  end_date?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicationCompliance {
  id: string;
  medication_id: string;
  senior_id: string;
  scheduled_time: string;
  taken_at?: string;
  confirmed_by: string;
  status: 'taken' | 'missed' | 'pending';
  notes?: string;
  created_at: string;
}

export function useSeniorMedications(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch active medications with prescriber info
  const { data: medications = [], isLoading } = useQuery({
    queryKey: ['senior-medications', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      // First, get medications
      const { data: medsData, error: medsError } = await supabase
        .from('senior_medications')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .eq('is_active', true)
        .order('scheduled_time');

      if (medsError) throw medsError;
      if (!medsData || medsData.length === 0) return [];

      // Then get prescriber profiles
      const prescriberIds = [...new Set(medsData.map((m: any) => m.prescribed_by))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', prescriberIds);

      return medsData.map((med: any) => {
        const profile = profilesData?.find(p => p.id === med.prescribed_by);
        return {
          ...med,
          prescribed_by_name: profile 
            ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown Provider'
            : 'Unknown Provider'
        };
      });
    },
    enabled: !!effectiveSeniorId
  });

  // Fetch today's compliance records
  const { data: todayCompliance = [] } = useQuery({
    queryKey: ['medication-compliance-today', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('medication_compliance')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .gte('scheduled_time', today)
        .lt('scheduled_time', `${today}T23:59:59`);

      if (error) throw error;
      return data;
    },
    enabled: !!effectiveSeniorId
  });

  // Record medication taken
  const recordCompliance = useMutation({
    mutationFn: async (params: {
      medication_id: string;
      scheduled_time: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('medication_compliance')
        .insert({
          medication_id: params.medication_id,
          senior_id: effectiveSeniorId!,
          scheduled_time: params.scheduled_time,
          taken_at: new Date().toISOString(),
          confirmed_by: user!.id,
          status: 'taken',
          notes: params.notes
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medication-compliance-today'] });
      toast.success('Medication confirmed');
    },
    onError: (error: Error) => {
      toast.error(`Failed to record: ${error.message}`);
    }
  });

  return {
    medications,
    todayCompliance,
    isLoading,
    recordCompliance: recordCompliance.mutate
  };
}
