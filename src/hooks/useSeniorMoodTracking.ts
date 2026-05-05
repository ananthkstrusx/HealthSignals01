import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface MoodEntry {
  mood_level: 'great' | 'okay' | 'down';
  mood_note?: string;
  activity_level?: string;
  sleep_hours?: number;
}

export function useSeniorMoodTracking() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Record mood and notify care team
  const recordMood = useMutation({
    mutationFn: async (moodData: MoodEntry) => {
      if (!user?.id) throw new Error('User not authenticated');

      // Insert mood record
      const { data: moodRecord, error: moodError } = await supabase
        .from('senior_mood_tracking')
        .insert({
          senior_id: user.id,
          ...moodData,
          recorded_at: new Date().toISOString()
        })
        .select()
        .single();

      if (moodError) throw moodError;

      // Get care team members
      const { data: careTeam } = await supabase
        .from('senior_care_team')
        .select('care_provider_id')
        .eq('senior_id', user.id)
        .eq('can_send_messages', true);

      // Send notifications to care team
      if (careTeam && careTeam.length > 0) {
        const notifications = careTeam.map(member => ({
          senior_id: user.id,
          sender_id: user.id,
          sender_type: 'senior' as const,
          recipient_id: member.care_provider_id,
          recipient_type: 'caregiver' as const,
          message_type: 'wellness' as const,
          subject: 'Mood Check Update',
          content: `Mood check recorded: ${moodData.mood_level}${moodData.mood_note ? ` - ${moodData.mood_note}` : ''}`,
          priority: moodData.mood_level === 'down' ? 'high' as const : 'normal' as const,
          metadata: { mood_record_id: moodRecord.id }
        }));

        await supabase.from('senior_care_messages').insert(notifications);
      }

      return moodRecord;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-mood-tracking'] });
      toast.success('Mood recorded and care team notified');
    },
    onError: (error: Error) => {
      toast.error(`Failed to record mood: ${error.message}`);
    }
  });

  return {
    recordMood: recordMood.mutate,
    isRecording: recordMood.isPending
  };
}
