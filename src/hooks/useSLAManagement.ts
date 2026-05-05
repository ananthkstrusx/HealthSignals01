
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SLADefinition {
  id: string;
  organization_id?: string;
  issue_type: string;
  priority: string;
  response_time_hours: number;
  resolution_time_hours: number;
  escalation_hours: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useSLAManagement = () => {
  const [slaDefinitions, setSlaDefinitions] = useState<SLADefinition[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSLADefinitions = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('sla_definitions')
        .select('*')
        .order('issue_type', { ascending: true })
        .order('priority', { ascending: false });

      if (error) {
        console.error('Error fetching SLA definitions:', error);
        return;
      }

      setSlaDefinitions(data || []);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const createSLA = useCallback(async (slaData: Omit<SLADefinition, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { data, error } = await supabase
        .from('sla_definitions')
        .insert(slaData)
        .select()
        .single();

      if (error) {
        console.error('Error creating SLA:', error);
        throw error;
      }

      await fetchSLADefinitions();
      return data;
    } catch (error) {
      console.error('Error creating SLA:', error);
      throw error;
    }
  }, [fetchSLADefinitions]);

  const updateSLA = useCallback(async (id: string, updates: Partial<SLADefinition>) => {
    try {
      const { error } = await supabase
        .from('sla_definitions')
        .update(updates)
        .eq('id', id);

      if (error) {
        console.error('Error updating SLA:', error);
        throw error;
      }

      await fetchSLADefinitions();
    } catch (error) {
      console.error('Error updating SLA:', error);
      throw error;
    }
  }, [fetchSLADefinitions]);

  const deleteSLA = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('sla_definitions')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting SLA:', error);
        throw error;
      }

      await fetchSLADefinitions();
    } catch (error) {
      console.error('Error deleting SLA:', error);
      throw error;
    }
  }, [fetchSLADefinitions]);

  useEffect(() => {
    fetchSLADefinitions();
  }, [fetchSLADefinitions]);

  return {
    slaDefinitions,
    loading,
    fetchSLADefinitions,
    createSLA,
    updateSLA,
    deleteSLA
  };
};
