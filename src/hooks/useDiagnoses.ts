
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Diagnosis {
  id: string;
  name: string;
  icd_code?: string;
  status?: string;
  diagnosed_on?: string;
  category?: string;
  notes?: string;
  user_id: string;
  diagnosis_id?: string;
}

export function useDiagnoses() {
  const { user } = useAuth();
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    async function fetchDiagnoses() {
      try {
        const { data, error } = await supabase
          .from('diagnoses')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setDiagnoses(data || []);
      } catch (err) {
        console.error('Error fetching diagnoses:', err);
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchDiagnoses();
  }, [user]);

  // Add a diagnosis
  const addDiagnosis = async (diagnosis: Omit<Diagnosis, 'id' | 'user_id'>) => {
    if (!user) return null;
    
    try {
      // Ensure diagnosis_id exists (generate a unique one if not provided)
      const diagnosisWithId = {
        ...diagnosis,
        diagnosis_id: diagnosis.diagnosis_id || `custom-${Date.now()}`,
        user_id: user.id
      };
      
      const { data, error } = await supabase
        .from('diagnoses')
        .insert([diagnosisWithId])
        .select()
        .single();
      
      if (error) throw error;
      
      setDiagnoses(prev => [data, ...prev]);
      return data;
    } catch (err) {
      console.error('Error adding diagnosis:', err);
      setError(err as Error);
      return null;
    }
  };

  // Update a diagnosis
  const updateDiagnosis = async (id: string, updates: Partial<Diagnosis>) => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from('diagnoses')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      setDiagnoses(prev => 
        prev.map(item => item.id === id ? { ...item, ...updates } : item)
      );
      return true;
    } catch (err) {
      console.error('Error updating diagnosis:', err);
      setError(err as Error);
      return false;
    }
  };

  // Delete a diagnosis
  const deleteDiagnosis = async (id: string) => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from('diagnoses')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      setDiagnoses(prev => prev.filter(item => item.id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting diagnosis:', err);
      setError(err as Error);
      return false;
    }
  };

  return { 
    diagnoses, 
    isLoading, 
    error,
    addDiagnosis,
    updateDiagnosis,
    deleteDiagnosis
  };
}
