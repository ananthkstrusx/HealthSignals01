
import { supabase } from '@/integrations/supabase/client';
import { MedicationReminder } from '@/models/medicationTypes';

export const fetchReminders = async (userId: string): Promise<MedicationReminder[]> => {
  try {
    const { data, error } = await supabase
      .from('medication_reminders')
      .select('*')
      .eq('user_id', userId)
      .order('reminder_time', { ascending: true });
    
    if (error) throw error;
    return (data || []).map(item => ({
      ...item,
      reminder_type: item.reminder_type as MedicationReminder['reminder_type']
    }));
  } catch (error) {
    console.error('Error fetching reminders:', error);
    return [];
  }
};

export const addReminder = async (
  userId: string,
  reminder: Omit<MedicationReminder, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<MedicationReminder | null> => {
  try {
    const { data, error } = await supabase
      .from('medication_reminders')
      .insert({ ...reminder, user_id: userId })
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      reminder_type: data.reminder_type as MedicationReminder['reminder_type']
    } : null;
  } catch (error) {
    console.error('Error adding reminder:', error);
    return null;
  }
};

export const updateReminder = async (
  reminderId: string,
  updates: Partial<Omit<MedicationReminder, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<MedicationReminder | null> => {
  try {
    const { data, error } = await supabase
      .from('medication_reminders')
      .update(updates)
      .eq('id', reminderId)
      .select()
      .single();
    
    if (error) throw error;
    return data ? {
      ...data,
      reminder_type: data.reminder_type as MedicationReminder['reminder_type']
    } : null;
  } catch (error) {
    console.error('Error updating reminder:', error);
    return null;
  }
};

export const deleteReminder = async (reminderId: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('medication_reminders')
      .delete()
      .eq('id', reminderId);
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting reminder:', error);
    return false;
  }
};
