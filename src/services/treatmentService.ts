
import { supabase } from '@/integrations/supabase/client';
import { Treatment } from '@/models/medicationTypes';

export const fetchTreatments = async (userId: string): Promise<Treatment[]> => {
  try {
    const { data, error } = await supabase
      .from('treatments')
      .select('*')
      .eq('user_id', userId)
      .order('start_date', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      ...item,
      treatment_type: item.treatment_type as Treatment['treatment_type'],
      status: item.status as Treatment['status']
    }));
  } catch (error) {
    console.error('Error fetching treatments:', error);
    return [];
  }
};

export const addTreatment = async (
  userId: string,
  treatment: Omit<Treatment, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<Treatment | null> => {
  try {
    const { data, error } = await supabase
      .from('treatments')
      .insert({ ...treatment, user_id: userId })
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      treatment_type: data.treatment_type as Treatment['treatment_type'],
      status: data.status as Treatment['status']
    } : null;
  } catch (error) {
    console.error('Error adding treatment:', error);
    return null;
  }
};

export const updateTreatment = async (
  treatmentId: string,
  updates: Partial<Omit<Treatment, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<Treatment | null> => {
  try {
    const { data, error } = await supabase
      .from('treatments')
      .update(updates)
      .eq('id', treatmentId)
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      treatment_type: data.treatment_type as Treatment['treatment_type'],
      status: data.status as Treatment['status']
    } : null;
  } catch (error) {
    console.error('Error updating treatment:', error);
    return null;
  }
};

export const deleteTreatment = async (treatmentId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('treatments')
      .delete()
      .eq('id', treatmentId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting treatment:', error);
    return false;
  }
};
