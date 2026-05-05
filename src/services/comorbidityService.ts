
import { supabase } from '@/integrations/supabase/client';
import { Comorbidity } from '@/models/diagnosticTypes';

// Fetch user's comorbidities
export const fetchComorbidities = async (userId?: string) => {
  if (!userId) return [];
  
  try {
    const { data, error } = await supabase
      .from('comorbidities')
      .select('*')
      .eq('user_id', userId)
      .order('diagnosed_on', { ascending: false });
    
    if (error) throw error;
    return data || [];
    
  } catch (error) {
    console.error('Error fetching comorbidities:', error);
    return [];
  }
};

// Add comorbidity
export const addComorbidity = async (
  userId: string,
  newComorbidity: Omit<Comorbidity, 'id' | 'user_id'>
) => {
  try {
    const comorbidityToInsert = {
      ...newComorbidity,
      user_id: userId
    };
    
    const { data, error } = await supabase
      .from('comorbidities')
      .insert(comorbidityToInsert)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error adding comorbidity:', error);
    return null;
  }
};
