import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SeniorCareMessage {
  id: string;
  senior_id: string;
  sender_id: string;
  sender_type: 'senior' | 'family' | 'caregiver' | 'physician' | 'nurse' | 'system';
  recipient_id: string;
  recipient_type: 'senior' | 'family' | 'caregiver' | 'physician' | 'nurse';
  message_type: 'general' | 'health_update' | 'wellness' | 'medication' | 'appointment' | 'emergency';
  subject: string | null;
  content: string;
  is_read: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
  read_at: string | null;
  sender_name?: string;
}

export function useSeniorCareMessages(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch messages
  const { data: messages = [], isLoading, error } = useQuery({
    queryKey: ['senior-care-messages', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      const { data, error } = await supabase
        .from('senior_care_messages')
        .select('*, profiles!senior_care_messages_sender_id_fkey(full_name)')
        .or(`senior_id.eq.${effectiveSeniorId},sender_id.eq.${user?.id},recipient_id.eq.${user?.id}`)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      return data.map((msg: any) => ({
        ...msg,
        sender_name: msg.profiles?.full_name || 'Unknown'
      }));
    },
    enabled: !!effectiveSeniorId
  });

  // Send message mutation
  const sendMessage = useMutation({
    mutationFn: async (messageData: {
      recipient_id: string;
      recipient_type: SeniorCareMessage['recipient_type'];
      sender_type: SeniorCareMessage['sender_type'];
      message_type: SeniorCareMessage['message_type'];
      subject?: string;
      content: string;
      priority?: SeniorCareMessage['priority'];
    }) => {
      const { data, error } = await supabase
        .from('senior_care_messages')
        .insert({
          senior_id: effectiveSeniorId!,
          sender_id: user!.id,
          ...messageData
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-care-messages'] });
      toast.success('Message sent successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to send message: ${error.message}`);
    }
  });

  // Mark message as read mutation
  const markAsRead = useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from('senior_care_messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', messageId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-care-messages'] });
    }
  });

  const unreadCount = messages.filter(m => !m.is_read && m.recipient_id === user?.id).length;

  return {
    messages,
    isLoading,
    error,
    sendMessage: sendMessage.mutate,
    markAsRead: markAsRead.mutate,
    unreadCount,
    isSending: sendMessage.isPending
  };
}
