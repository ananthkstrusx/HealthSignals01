import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SeniorAppointment {
  id: string;
  senior_id: string;
  provider_id: string;
  provider_name?: string;
  provider_specialty?: string;
  appointment_date: string;
  appointment_time: string;
  appointment_type: 'video' | 'in-person' | 'phone';
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  video_call_url?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export function useSeniorAppointments(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch upcoming appointments
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['senior-appointments', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('senior_appointments')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .eq('status', 'scheduled')
        .gte('appointment_date', now.split('T')[0])
        .order('appointment_date')
        .order('appointment_time')
        .limit(10);

      if (error) throw error;

      if (!data || data.length === 0) return [];

      // Fetch provider details for each appointment
      const providerIds = [...new Set(data.map(apt => apt.provider_id))];
      
      const { data: providersData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', providerIds);

      // Fetch provider roles
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', providerIds);

      return data.map((apt: any) => {
        const provider = providersData?.find(p => p.id === apt.provider_id);
        const providerRole = rolesData?.find(r => r.user_id === apt.provider_id);
        const providerName = provider 
          ? [provider.first_name, provider.last_name].filter(Boolean).join(' ') || provider.contact_email || 'Unknown Provider'
          : 'Unknown Provider';

        return {
          ...apt,
          provider_name: providerName,
          provider_specialty: providerRole?.role || 'Healthcare Provider'
        };
      });
    },
    enabled: !!effectiveSeniorId
  });

  // Schedule new appointment
  const scheduleAppointment = useMutation({
    mutationFn: async (appointmentData: {
      provider_id: string;
      appointment_date: string;
      appointment_time: string;
      appointment_type: 'video' | 'in-person' | 'phone';
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('senior_appointments')
        .insert({
          senior_id: effectiveSeniorId!,
          ...appointmentData,
          status: 'scheduled'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-appointments'] });
      toast.success('Appointment scheduled successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to schedule: ${error.message}`);
    }
  });

  return {
    appointments,
    isLoading,
    scheduleAppointment: scheduleAppointment.mutate
  };
}
