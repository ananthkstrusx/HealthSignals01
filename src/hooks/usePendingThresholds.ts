
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface PendingThreshold {
  id: string;
  parameter_name: string;
  parameter_type: string;
  min_value: number | null;
  max_value: number | null;
  unit: string | null;
  age_range_min: number | null;
  age_range_max: number | null;
  gender: string;
  diagnosis_codes: string[] | null;
  notes: string | null;
  created_at: string;
  created_by_email?: string;
}

export const usePendingThresholds = () => {
  const [pendingThresholds, setPendingThresholds] = useState<PendingThreshold[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchPendingThresholds = async () => {
    try {
      setLoading(true);
      
      // Try the simple query first to avoid foreign key issues
      const { data, error } = await supabase
        .from('medical_thresholds')
        .select('*')
        .eq('approval_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setPendingThresholds(data || []);
    } catch (error: any) {
      console.error('Error fetching pending thresholds:', error);
      toast({
        title: 'Error',
        description: 'Failed to load pending thresholds',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const approveThreshold = async (thresholdId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('medical_thresholds')
        .update({
          approval_status: 'approved',
          approved_by: user.id
        })
        .eq('id', thresholdId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Threshold approved successfully'
      });

      fetchPendingThresholds();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to approve threshold',
        variant: 'destructive'
      });
    }
  };

  const rejectThreshold = async (thresholdId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('medical_thresholds')
        .update({
          approval_status: 'rejected',
          approved_by: user.id
        })
        .eq('id', thresholdId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Threshold rejected'
      });

      fetchPendingThresholds();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to reject threshold',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchPendingThresholds();
  }, []);

  return {
    pendingThresholds,
    loading,
    approveThreshold,
    rejectThreshold,
    refetch: fetchPendingThresholds
  };
};
