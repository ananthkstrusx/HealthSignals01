
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface Threshold {
  id: string;
  user_id: string | null;
  parameter_name: string;
  parameter_type: string;
  min_value: number | null;
  max_value: number | null;
  unit: string | null;
  age_range_min: number | null;
  age_range_max: number | null;
  gender: string;
  diagnosis_codes: string[] | null;
  approval_status: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  created_by: string;
  approved_by: string | null;
  approved_at: string | null;
  patient_name?: string;
}

export const useThresholds = () => {
  const [thresholds, setThresholds] = useState<Threshold[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // SECURITY FIX: Use server-validated permissions
  const permissions = useSecurePermissions(user?.id);
  const isMedicalProvider = () => permissions.isMedicalProvider();
  const isAdmin = () => permissions.isAdmin();

  const fetchThresholds = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      
      // Healthcare providers see all thresholds they can manage
      const isHealthProvider = isMedicalProvider() || isAdmin();
      
      console.log('User role for thresholds fetch - isHealthProvider:', isHealthProvider);
      console.log('Is health provider:', isHealthProvider);
      
      if (isHealthProvider) {
        // Healthcare providers see all thresholds they can manage
        const { data, error } = await supabase
          .from('medical_thresholds')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching thresholds:', error);
          throw error;
        }
        
        // Get patient names separately to avoid join issues
        const thresholdsWithPatientNames = await Promise.all(
          (data || []).map(async (threshold) => {
            if (threshold.user_id) {
              try {
                const { data: profile } = await supabase
                  .from('profiles')
                  .select('first_name, last_name')
                  .eq('id', threshold.user_id)
                  .maybeSingle();
                
                return {
                  ...threshold,
                  patient_name: profile 
                    ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
                    : 'Unknown Patient'
                };
              } catch (error) {
                console.error('Error fetching patient name:', error);
                return { ...threshold, patient_name: 'Unknown Patient' };
              }
            }
            return { ...threshold, patient_name: 'Unknown Patient' };
          })
        );
        
        setThresholds(thresholdsWithPatientNames);
      } else {
        // Patients see only their own approved thresholds
        const { data, error } = await supabase
          .from('medical_thresholds')
          .select('*')
          .eq('user_id', user.id)
          .eq('approval_status', 'approved')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching patient thresholds:', error);
          throw error;
        }
        setThresholds(data || []);
      }
    } catch (error: any) {
      console.error('Error fetching thresholds:', error);
      toast({
        title: 'Error',
        description: 'Failed to load thresholds',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteThreshold = async (thresholdId: string) => {
    if (!user) return false;
    
    // Healthcare providers can delete thresholds
    const isHealthProvider = isMedicalProvider() || isAdmin();
    
    if (!isHealthProvider) {
      toast({
        title: 'Access Denied',
        description: 'Only healthcare providers can delete thresholds',
        variant: 'destructive'
      });
      return false;
    }
    
    try {
      const { error } = await supabase
        .from('medical_thresholds')
        .delete()
        .eq('id', thresholdId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Medical threshold deleted successfully'
      });

      fetchThresholds();
      return true;
    } catch (error: any) {
      console.error('Error deleting threshold:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete threshold',
        variant: 'destructive'
      });
      return false;
    }
  };

  useEffect(() => {
    fetchThresholds();
  }, [user]);

  return {
    thresholds,
    loading,
    refetch: fetchThresholds,
    deleteThreshold
  };
};
