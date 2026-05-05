import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AvailabilitySlot {
  id: string;
  provider_id: string;
  slot_date: string;
  slot_time: string;
  slot_end_time: string;
  is_booked: boolean;
  consultation_type: string;
  consultation_fee: number;
  max_participants: number;
  current_participants: number;
  teams_event_id?: string;
}

export const useProviderAvailability = (providerId?: string) => {
  const { toast } = useToast();
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAvailability = useCallback(async (date?: string, providerFilter?: string) => {
    try {
      setLoading(true);
      let query = supabase
        .from('provider_availability_slots')
        .select('*')
        .eq('is_booked', false);

      if (providerFilter) {
        query = query.eq('provider_id', providerFilter);
      }

      if (date) {
        query = query.eq('slot_date', date);
      } else {
        // Get slots for next 30 days
        const today = new Date().toISOString().split('T')[0];
        query = query.gte('slot_date', today);
      }

      const { data, error } = await query.order('slot_date').order('slot_time');

      if (error) throw error;
      setSlots(data || []);
    } catch (error) {
      console.error('Error fetching availability:', error);
      toast({
        title: 'Error',
        description: 'Failed to load available slots',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const generateSlots = useCallback(async (
    providerId: string,
    startDate: string,
    endDate: string,
    dailySchedule: {
      startTime: string;
      endTime: string;
      breakStart?: string;
      breakEnd?: string;
      slotDuration: number;
      consultationType: string;
      consultationFee: number;
    }
  ): Promise<boolean> => {
    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke('generate-availability-slots', {
        body: {
          providerId,
          startDate,
          endDate,
          ...dailySchedule,
        },
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Availability slots generated successfully',
      });

      await fetchAvailability(undefined, providerId);
      return true;
    } catch (error) {
      console.error('Error generating slots:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate availability slots',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast, fetchAvailability]);

  const bookSlot = useCallback(async (slotId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('provider_availability_slots')
        .update({
          is_booked: true,
          current_participants: 1,
        })
        .eq('id', slotId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Slot booked successfully',
      });

      return true;
    } catch (error) {
      console.error('Error booking slot:', error);
      toast({
        title: 'Error',
        description: 'Failed to book slot',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  const deleteSlot = useCallback(async (slotId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('provider_availability_slots')
        .delete()
        .eq('id', slotId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Slot deleted successfully',
      });

      return true;
    } catch (error) {
      console.error('Error deleting slot:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete slot',
        variant: 'destructive',
      });
      return false;
    }
  }, [toast]);

  useEffect(() => {
    if (providerId) {
      fetchAvailability(undefined, providerId);
    }
  }, [providerId, fetchAvailability]);

  return {
    slots,
    loading,
    fetchAvailability,
    generateSlots,
    bookSlot,
    deleteSlot,
  };
};
