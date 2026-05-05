
import { supabase } from '@/integrations/supabase/client';
import { Medication } from '@/models/diagnosticTypes';

// Fetch user's medications
export const fetchMedications = async (userId?: string) => {
  if (!userId) return [];
  
  try {
    console.log("Fetching medications for userId:", userId);
    const { data, error } = await supabase
      .from('medications')
      .select('*')
      .eq('user_id', userId)
      .order('start_date', { ascending: false });
    
    if (error) {
      console.error("Supabase error fetching medications:", error);
      throw error;
    }
    
    console.log("Medications fetched successfully:", data);
    return data || [];
    
  } catch (error) {
    console.error('Error fetching medications:', error);
    return [];
  }
};

// Add medication
export const addMedication = async (
  userId: string,
  newMedication: Omit<Medication, 'id' | 'user_id'>
) => {
  try {
    console.log("Adding medication with data:", newMedication);
    
    const medicationToInsert = {
      ...newMedication,
      user_id: userId
    };
    
    const { data, error } = await supabase
      .from('medications')
      .insert(medicationToInsert)
      .select()
      .single();
    
    if (error) {
      console.error("Supabase error adding medication:", error);
      throw error;
    }
    
    console.log("Medication added successfully:", data);
    return data;
  } catch (error) {
    console.error('Error adding medication:', error);
    return null;
  }
};

// Update medication
export const updateMedication = async (
  medicationId: string,
  updatedMedication: Partial<Omit<Medication, 'id' | 'user_id'>>
) => {
  try {
    const { data, error } = await supabase
      .from('medications')
      .update(updatedMedication)
      .eq('id', medicationId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating medication:', error);
    return null;
  }
};

// Delete medication
export const deleteMedication = async (medicationId: string) => {
  try {
    const { error } = await supabase
      .from('medications')
      .delete()
      .eq('id', medicationId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting medication:', error);
    return false;
  }
};
