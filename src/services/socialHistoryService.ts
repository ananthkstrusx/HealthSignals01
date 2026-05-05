
import { supabase } from '@/integrations/supabase/client';
import { SocialHistoryEntry } from '@/components/social-history/data-models';

/**
 * Fetches all social history entries for a user
 */
export async function fetchSocialHistoryEntries(userId: string) {
  if (!userId) return [];
  
  const { data, error } = await supabase
    .from('social_history')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error("Error fetching social history entries:", error);
    throw error;
  }
  
  // Use the as unknown as SocialHistoryEntry[] pattern to handle type conversion
  return (data as unknown as SocialHistoryEntry[]) || [];
}

/**
 * Adds a new social history entry
 */
export async function addSocialHistoryEntry(userId: string, entry: Omit<SocialHistoryEntry, "id" | "created_at" | "updated_at" | "user_id">) {
  if (!userId) return false;
  
  // Map the form data to match the database schema exactly
  const dbEntry = {
    user_id: userId,
    category: entry.category,
    subcategory: entry.subcategory,
    status: entry.status || null,
    details: entry.details || null,
    quantity: entry.quantity || null,
    frequency: entry.frequency || null,
    impact_level: entry.impact_level || null,
    started_on: entry.started_on || null,
    ended_on: entry.ended_on || null,
    notes: entry.notes || null,
    structured_data: entry.structured_data || null,
    high_risk: entry.high_risk || false
  };
  
  console.log('Inserting social history entry:', dbEntry);
  
  // Insert the entry with type assertion to handle enum compatibility
  const { data, error } = await supabase
    .from('social_history')
    .insert([dbEntry as any])
    .select();
    
  if (error) {
    console.error("Error adding social history entry:", error);
    throw error;
  }
  
  console.log('Successfully inserted social history entry:', data);
  return data && data.length > 0;
}

/**
 * Updates an existing social history entry
 */
export async function updateSocialHistoryEntry(userId: string, id: string, updates: Partial<SocialHistoryEntry>) {
  if (!userId) return false;
  
  // Map updates to database schema
  const dbUpdates: any = {};
  
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.details !== undefined) dbUpdates.details = updates.details;
  if (updates.quantity !== undefined) dbUpdates.quantity = updates.quantity;
  if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency;
  if (updates.impact_level !== undefined) dbUpdates.impact_level = updates.impact_level;
  if (updates.started_on !== undefined) dbUpdates.started_on = updates.started_on;
  if (updates.ended_on !== undefined) dbUpdates.ended_on = updates.ended_on;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.structured_data !== undefined) dbUpdates.structured_data = updates.structured_data;
  if (updates.high_risk !== undefined) dbUpdates.high_risk = updates.high_risk;
  
  const { error } = await supabase
    .from('social_history')
    .update(dbUpdates)
    .eq('id', id)
    .eq('user_id', userId);
    
  if (error) {
    console.error("Error updating social history entry:", error);
    throw error;
  }
  
  return true;
}

/**
 * Deletes a social history entry
 */
export async function deleteSocialHistoryEntry(userId: string, id: string) {
  if (!userId) return false;
  
  const { error } = await supabase
    .from('social_history')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
    
  if (error) {
    console.error("Error deleting social history entry:", error);
    throw error;
  }
  
  return true;
}

/**
 * Creates initial social history entries for a new user
 */
export async function createInitialSocialHistoryEntries(userId: string) {
  if (!userId) return false;
  
  // Define standard initial entries every user should have
  const initialEntries = [
    {
      user_id: userId,
      category: 'substance_use',
      subcategory: 'alcohol',
      status: 'None',
      details: 'No alcohol consumption',
      quantity: '0',
      frequency: 'Never',
      impact_level: 'None'
    },
    {
      user_id: userId,
      category: 'substance_use',
      subcategory: 'tobacco_smoking',
      status: 'None',
      details: 'Non-smoker',
      quantity: '0',
      frequency: 'Never',
      impact_level: 'None'
    },
    {
      user_id: userId,
      category: 'lifestyle',
      subcategory: 'physical_activity',
      status: 'Active',
      details: 'Regular exercise routine',
      structured_data: {
        activity_level: 'Moderate'
      },
      frequency: '3 times per week',
      impact_level: 'Moderate'
    },
    {
      user_id: userId,
      category: 'diet_nutrition',
      subcategory: 'diet_type',
      status: 'Current',
      details: 'Balanced diet with regular meals',
      structured_data: {
        diet_type: 'Non Vegetarian',
        meals_per_day: 3
      }
    }
  ];
  
  const { error } = await supabase
    .from('social_history')
    .insert(initialEntries as any);
    
  if (error) {
    console.error("Error creating initial social history entries:", error);
    throw error;
  }
  
  return true;
}
