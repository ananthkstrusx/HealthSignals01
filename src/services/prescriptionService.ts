
import { supabase } from '@/integrations/supabase/client';
import { Prescription } from '@/models/medicationTypes';

export const fetchPrescriptions = async (userId: string): Promise<Prescription[]> => {
  try {
    const { data, error } = await supabase
      .from('prescriptions')
      .select('*')
      .eq('user_id', userId)
      .order('prescription_date', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      ...item,
      status: item.status as Prescription['status']
    }));
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    return [];
  }
};

export const addPrescription = async (
  userId: string,
  prescription: Omit<Prescription, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<Prescription | null> => {
  try {
    const { data, error } = await supabase
      .from('prescriptions')
      .insert({ ...prescription, user_id: userId })
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      status: data.status as Prescription['status']
    } : null;
  } catch (error) {
    console.error('Error adding prescription:', error);
    return null;
  }
};

export const updatePrescription = async (
  prescriptionId: string,
  updates: Partial<Omit<Prescription, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<Prescription | null> => {
  try {
    const { data, error } = await supabase
      .from('prescriptions')
      .update(updates)
      .eq('id', prescriptionId)
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      status: data.status as Prescription['status']
    } : null;
  } catch (error) {
    console.error('Error updating prescription:', error);
    return null;
  }
};

export const deletePrescription = async (prescriptionId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('prescriptions')
      .delete()
      .eq('id', prescriptionId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting prescription:', error);
    return false;
  }
};
