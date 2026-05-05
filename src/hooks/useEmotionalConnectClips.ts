import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';

export interface EmotionalClip {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_type: 'senior' | 'family';
  clip_type: 'voice' | 'video';
  storage_path: string;
  duration_seconds: number;
  thumbnail_path: string | null;
  caption: string | null;
  is_viewed: boolean;
  viewed_at: string | null;
  created_at: string;
  sender_name?: string;
  recipient_name?: string;
}

interface UseEmotionalConnectClipsReturn {
  receivedClips: EmotionalClip[];
  sentClips: EmotionalClip[];
  unviewedCount: number;
  isLoading: boolean;
  error: Error | null;
  markAsViewed: (clipId: string) => Promise<void>;
  deleteClip: (clipId: string, storagePath: string) => Promise<void>;
  getClipUrl: (storagePath: string) => Promise<string | null>;
  refetch: () => void;
}

export function useEmotionalConnectClips(): UseEmotionalConnectClipsReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch received clips
  const { 
    data: receivedClips = [], 
    isLoading: loadingReceived,
    error: receivedError,
    refetch: refetchReceived
  } = useQuery({
    queryKey: ['emotional-clips-received', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('emotional_connect_clips')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch sender names
      const senderIds = [...new Set(data?.map(c => c.sender_id) || [])];
      if (senderIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', senderIds);

        const nameMap = new Map(profiles?.map(p => [p.id, `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown']) || []);
        
        return (data || []).map(clip => ({
          ...clip,
          sender_name: nameMap.get(clip.sender_id) || 'Unknown'
        })) as EmotionalClip[];
      }

      return (data || []) as EmotionalClip[];
    },
    enabled: !!user?.id
  });

  // Fetch sent clips
  const { 
    data: sentClips = [], 
    isLoading: loadingSent,
    error: sentError,
    refetch: refetchSent
  } = useQuery({
    queryKey: ['emotional-clips-sent', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('emotional_connect_clips')
        .select('*')
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch recipient names
      const recipientIds = [...new Set(data?.map(c => c.recipient_id) || [])];
      if (recipientIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', recipientIds);

        const nameMap = new Map(profiles?.map(p => [p.id, `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown']) || []);
        
        return (data || []).map(clip => ({
          ...clip,
          recipient_name: nameMap.get(clip.recipient_id) || 'Unknown'
        })) as EmotionalClip[];
      }

      return (data || []) as EmotionalClip[];
    },
    enabled: !!user?.id
  });

  // Real-time subscription for new clips
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('emotional-clips-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emotional_connect_clips',
          filter: `recipient_id=eq.${user.id}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['emotional-clips-received', user.id] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emotional_connect_clips',
          filter: `sender_id=eq.${user.id}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['emotional-clips-sent', user.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);

  // Mark clip as viewed
  const markAsViewed = async (clipId: string) => {
    const { error } = await supabase
      .from('emotional_connect_clips')
      .update({ is_viewed: true, viewed_at: new Date().toISOString() })
      .eq('id', clipId);

    if (error) throw error;
    
    queryClient.invalidateQueries({ queryKey: ['emotional-clips-received', user?.id] });
  };

  // Delete clip
  const deleteClip = async (clipId: string, storagePath: string) => {
    // Delete from storage
    await supabase.storage.from('emotional-connect').remove([storagePath]);
    
    // Delete from database
    const { error } = await supabase
      .from('emotional_connect_clips')
      .delete()
      .eq('id', clipId);

    if (error) throw error;
    
    queryClient.invalidateQueries({ queryKey: ['emotional-clips-sent', user?.id] });
  };

  // Get signed URL for clip playback
  const getClipUrl = async (storagePath: string): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from('emotional-connect')
      .createSignedUrl(storagePath, 3600); // 1 hour expiry

    if (error) {
      console.error('Error getting clip URL:', error);
      return null;
    }

    return data?.signedUrl || null;
  };

  const unviewedCount = receivedClips.filter(c => !c.is_viewed).length;

  const refetch = () => {
    refetchReceived();
    refetchSent();
  };

  return {
    receivedClips,
    sentClips,
    unviewedCount,
    isLoading: loadingReceived || loadingSent,
    error: receivedError || sentError,
    markAsViewed,
    deleteClip,
    getClipUrl,
    refetch
  };
}
