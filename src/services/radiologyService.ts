
import { supabase } from '@/integrations/supabase/client';
import { RadiologyTest } from '@/models/diagnosticTypes';

// Fetch user's radiology tests
export const fetchRadiologyTests = async (userId?: string) => {
  if (!userId) return [];
  
  try {
    const { data, error } = await supabase
      .from('radiology_tests')
      .select('*')
      .eq('user_id', userId)
      .order('test_date', { ascending: false });
    
    if (error) throw error;
    return data || [];
    
  } catch (error) {
    console.error('Error fetching radiology tests:', error);
    return [];
  }
};

// Add radiology test
export const addRadiologyTest = async (
  userId: string,
  newTest: Omit<RadiologyTest, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) => {
  try {
    const testToInsert = {
      ...newTest,
      user_id: userId
    };
    
    const { data, error } = await supabase
      .from('radiology_tests')
      .insert(testToInsert)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error adding radiology test:', error);
    return null;
  }
};

// Update radiology test
export const updateRadiologyTest = async (updatedTest: RadiologyTest) => {
  try {
    const { data, error } = await supabase
      .from('radiology_tests')
      .update({
        test_name: updatedTest.test_name,
        test_date: updatedTest.test_date,
        results: updatedTest.results,
        diagnosis: updatedTest.diagnosis,
        icd_code: updatedTest.icd_code,
        is_liver_imaging: updatedTest.is_liver_imaging,
        fatty_liver_present: updatedTest.fatty_liver_present,
        fatty_liver_stage: updatedTest.fatty_liver_stage,
        referring_physician: updatedTest.referring_physician,
        notes: updatedTest.notes,
        source: updatedTest.source
      })
      .eq('id', updatedTest.id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating radiology test:', error);
    return null;
  }
};

// Delete radiology test
export const deleteRadiologyTest = async (testId: string) => {
  try {
    const { error } = await supabase
      .from('radiology_tests')
      .delete()
      .eq('id', testId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting radiology test:', error);
    return false;
  }
};
