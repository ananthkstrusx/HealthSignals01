
import { supabase } from '@/integrations/supabase/client';
import { CancerMarker } from '@/models/diagnosticTypes';

// Fetch user's cancer markers
export const fetchCancerMarkers = async (userId?: string) => {
  if (!userId) return [];
  
  try {
    const { data, error } = await supabase
      .from('cancer_markers')
      .select('*')
      .eq('user_id', userId)
      .order('detection_date', { ascending: false });
    
    if (error) {
      console.error('Error fetching cancer markers:', error);
      throw error;
    }
    
    return data || [];
    
  } catch (error) {
    console.error('Error fetching cancer markers:', error);
    return [];
  }
};

// Add cancer marker
export const addCancerMarker = async (
  userId: string,
  newMarker: Omit<CancerMarker, 'id' | 'user_id'>
) => {
  try {
    console.log('Adding cancer marker for user:', userId, 'Data:', newMarker);
    
    const markerToInsert = {
      ...newMarker,
      user_id: userId
    };
    
    const { data, error } = await supabase
      .from('cancer_markers')
      .insert(markerToInsert)
      .select()
      .single();
    
    if (error) {
      console.error('Supabase error adding cancer marker:', error);
      throw error;
    }
    
    console.log('Successfully added cancer marker:', data);
    return data;
  } catch (error) {
    console.error('Error adding cancer marker:', error);
    return null;
  }
};

// Update cancer marker
export const updateCancerMarker = async (
  markerData: CancerMarker
) => {
  try {
    const { id, ...markerToUpdate } = markerData;
    
    const { data, error } = await supabase
      .from('cancer_markers')
      .update(markerToUpdate)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating cancer marker:', error);
    return null;
  }
};

// Delete cancer marker
export const deleteCancerMarker = async (markerId: string) => {
  try {
    const { error } = await supabase
      .from('cancer_markers')
      .delete()
      .eq('id', markerId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting cancer marker:', error);
    return false;
  }
};
