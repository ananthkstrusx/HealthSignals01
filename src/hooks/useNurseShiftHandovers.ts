import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface NurseShiftHandover {
  id: string;
  shift_type: 'morning' | 'afternoon' | 'evening' | 'night';
  handed_over_by: string;
  handed_over_by_name: string;
  handed_over_to?: string;
  handed_over_to_name?: string;
  handover_notes: string;
  highlights: string[];
  shift_date: string;
  handover_time: string;
  patient_summaries?: any;
  created_at: string;
  updated_at: string;
}

export const useNurseShiftHandovers = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [handovers, setHandovers] = useState<NurseShiftHandover[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHandovers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('nurse_shift_handovers')
        .select('*')
        .order('handover_time', { ascending: false })
        .limit(20);

      if (error) throw error;
      setHandovers((data || []) as NurseShiftHandover[]);
    } catch (error: any) {
      console.error('Error fetching shift handovers:', error);
      toast({
        title: 'Error',
        description: 'Failed to load shift handovers',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addHandover = async (handover: Omit<NurseShiftHandover, 'id' | 'handed_over_by' | 'handed_over_by_name' | 'handover_time' | 'created_at' | 'updated_at'>) => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to submit a handover',
        variant: 'destructive',
      });
      return null;
    }

    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, contact_email')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
      }

      const handoverByName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 
                             profile?.contact_email || 
                             user.email || 
                             'Unknown';

      const { data, error } = await supabase
        .from('nurse_shift_handovers')
        .insert({
          ...handover,
          handed_over_by: user.id,
          handed_over_by_name: handoverByName,
        })
        .select()
        .maybeSingle();

      if (error) {
        console.error('Error inserting handover:', error);
        throw error;
      }

      toast({
        title: 'Success',
        description: 'Shift handover submitted successfully',
      });

      await fetchHandovers();
      return data;
    } catch (error: any) {
      console.error('Error adding shift handover:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit shift handover',
        variant: 'destructive',
      });
      return null;
    }
  };

  const getNurseList = async () => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role, profiles(first_name, last_name, contact_email)')
        .in('role', ['nurse', 'physician'])
        .limit(50);

      if (error) {
        console.error('Error fetching nurse list from user_roles:', error);
        // Fallback: try to get nurses directly from profiles if RLS blocks user_roles
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, contact_email')
          .not('first_name', 'is', null)
          .limit(50);
        
        if (profilesError) throw profilesError;
        
        return profilesData?.map(profile => ({
          id: profile.id,
          name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.contact_email || 'Unknown'
        })) || [];
      }
      
      return data?.map(item => {
        const profile = item.profiles as any;
        const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 
                     profile?.contact_email || 'Unknown Nurse';
        return {
          id: item.user_id,
          name
        };
      }) || [];
    } catch (error: any) {
      console.error('Error fetching nurse list:', error);
      return [];
    }
  };

  useEffect(() => {
    fetchHandovers();
  }, []);

  return {
    handovers,
    loading,
    addHandover,
    getNurseList,
    refetch: fetchHandovers,
  };
};
