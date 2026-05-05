
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Appointment, AppointmentBookingData } from '@/types/appointments';

export const useAppointments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .or(`patient_id.eq.${user.id},physician_id.eq.${user.id},created_by.eq.${user.id}`)
        .order('appointment_date', { ascending: false });

      if (error) throw error;
      
      // Type assertion to ensure the data matches our Appointment interface
      setAppointments((data || []) as Appointment[]);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch appointments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createAppointment = async (appointmentData: AppointmentBookingData) => {
    if (!user) throw new Error('User not authenticated');

    try {
      // Generate meeting URL based on platform
      let meetingUrl = '';
      let meetingId = '';

      if (appointmentData.meeting_platform === 'teams') {
        meetingId = `teams_${Date.now()}`;
        meetingUrl = `https://teams.microsoft.com/l/meetup-join/${meetingId}`;
      } else if (appointmentData.meeting_platform === 'google_meet') {
        meetingId = `meet_${Date.now()}`;
        meetingUrl = `https://meet.google.com/${meetingId}`;
      }

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          patient_id: appointmentData.patient_id,
          physician_id: appointmentData.physician_id,
          appointment_date: appointmentData.appointment_date,
          appointment_time: appointmentData.appointment_time,
          appointment_type: appointmentData.appointment_type,
          meeting_platform: appointmentData.meeting_platform,
          meeting_url: meetingUrl,
          meeting_id: meetingId,
          auto_record: appointmentData.auto_record,
          auto_transcribe: appointmentData.auto_transcribe,
          virtual_waiting_room: appointmentData.virtual_waiting_room,
          duration_minutes: appointmentData.duration_minutes,
          notes: appointmentData.notes,
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Appointment Created',
        description: `Your appointment has been scheduled for ${appointmentData.appointment_date} at ${appointmentData.appointment_time}`,
      });

      fetchAppointments();
      return data;
    } catch (error) {
      console.error('Error creating appointment:', error);
      toast({
        title: 'Error',
        description: 'Failed to create appointment',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const updateAppointment = async (appointmentId: string, updates: Partial<Appointment>) => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Appointment Updated',
        description: 'Your appointment has been updated successfully',
      });

      fetchAppointments();
      return data;
    } catch (error) {
      console.error('Error updating appointment:', error);
      toast({
        title: 'Error',
        description: 'Failed to update appointment',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const cancelAppointment = async (appointmentId: string, reason?: string) => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({
          status: 'cancelled',
          notes: reason ? `Cancelled: ${reason}` : 'Cancelled by user',
          updated_at: new Date().toISOString(),
        })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Appointment Cancelled',
        description: 'Your appointment has been cancelled',
      });

      fetchAppointments();
      return data;
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      toast({
        title: 'Error',
        description: 'Failed to cancel appointment',
        variant: 'destructive',
      });
      throw error;
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [user]);

  return {
    appointments,
    loading,
    fetchAppointments,
    createAppointment,
    updateAppointment,
    cancelAppointment,
  };
};
