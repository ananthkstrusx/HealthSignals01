
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { BloodWorkEntry, TimeframeFilter } from './types';

export const useBloodWork = (timeframe?: TimeframeFilter, targetUserId?: string) => {
  const [isLoading, setIsLoading] = useState(false);
  const [bloodWork, setBloodWork] = useState<BloodWorkEntry[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchBloodWork();
  }, [timeframe, targetUserId]);

  const fetchBloodWork = async () => {
    setIsLoading(true);
    try {
      let userId = targetUserId;
      
      if (!userId) {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) return;
        userId = user.user.id;
      }
      
      let query = supabase
        .from('blood_work')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false });
      
      if (timeframe && timeframe !== 'all') {
        // Add timeframe filter based on the selected timeframe
        const now = new Date();
        let startDate;
        
        if (timeframe === 'week') {
          startDate = new Date(now.setDate(now.getDate() - 7));
        } else if (timeframe === 'month') {
          startDate = new Date(now.setMonth(now.getMonth() - 1));
        } else if (timeframe === 'year') {
          startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        }
        
        if (startDate) {
          query = query.gte('date', startDate.toISOString());
        }
      }

      const { data, error } = await query;
      
      if (error) throw error;
      setBloodWork(data || []);
    } catch (error: any) {
      console.error('Error fetching blood work data:', error);
      toast({
        title: "Error",
        description: `Failed to fetch blood work: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addBloodWork = async (formData: Omit<BloodWorkEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      setIsLoading(true);
      
      let userId = targetUserId;
      
      if (!userId) {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) {
          throw new Error("User not authenticated");
        }
        userId = user.user.id;
      }
      
      const { error } = await supabase.from('blood_work').insert({
        ...formData,
        user_id: userId,
      });
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Blood work data saved successfully",
      });
      
      // Dispatch event for AcuVital panels to auto-refresh
      window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', { 
        detail: { source: 'blood_work' } 
      }));
      
      fetchBloodWork(); // Refresh the list
      return true;
    } catch (error: any) {
      console.error("Error saving blood work:", error);
      toast({
        title: "Error",
        description: `Failed to save blood work data: ${error.message}`,
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    bloodWork,
    isLoading,
    addBloodWork
  };
};
