
import { supabase } from '@/integrations/supabase/client';

export interface UserActivity {
  id: string;
  user_id: string;
  activity_type: string;
  description: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export type ActivityType = 
  | 'health_scan'
  | 'ai_assessment'
  | 'medication_added'
  | 'medication_updated'
  | 'medical_record_updated'
  | 'appointment_scheduled'
  | 'biomarker_reading'
  | 'symptom_assessment'
  | 'profile_updated'
  | 'document_uploaded';

export const logActivity = async (
  activityType: ActivityType,
  description: string,
  metadata: Record<string, any> = {}
): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.warn('No authenticated user found for activity logging');
      return false;
    }

    const { error } = await supabase
      .from('user_activities')
      .insert({
        user_id: user.id,
        activity_type: activityType,
        description,
        metadata
      });

    if (error) {
      console.error('Error logging activity:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Unexpected error logging activity:', error);
    return false;
  }
};

export const fetchUserActivities = async (limit: number = 10): Promise<UserActivity[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.warn('No authenticated user found for fetching activities');
      return [];
    }

    const { data, error } = await supabase
      .from('user_activities')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching activities:', error);
      return [];
    }

    // Transform the data to ensure metadata is properly typed
    return (data || []).map(item => ({
      ...item,
      metadata: typeof item.metadata === 'object' && item.metadata !== null 
        ? item.metadata as Record<string, any>
        : {}
    }));
  } catch (error) {
    console.error('Unexpected error fetching activities:', error);
    return [];
  }
};

export const getActivityIcon = (activityType: ActivityType): string => {
  const iconMap: Record<ActivityType, string> = {
    health_scan: 'H',
    ai_assessment: 'A',
    medication_added: 'M',
    medication_updated: 'M',
    medical_record_updated: 'R',
    appointment_scheduled: 'C',
    biomarker_reading: 'B',
    symptom_assessment: 'S',
    profile_updated: 'P',
    document_uploaded: 'D'
  };
  
  return iconMap[activityType] || 'A';
};

export const getRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInHours / 24);
  
  if (diffInHours < 1) {
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    return diffInMinutes < 1 ? 'Just now' : `${diffInMinutes} minutes ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
  } else if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
  } else {
    return date.toLocaleDateString();
  }
};
