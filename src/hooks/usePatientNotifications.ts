import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface PatientNotification {
  id: string;
  user_id: string;
  notification_type: string;
  title: string;
  body: string;
  severity: string;
  channel: string;
  is_read: boolean;
  delivered_at: string | null;
  metadata: Record<string, any>;
  source_module: string;
  created_at: string;
}

export interface NotificationPreference {
  id: string;
  user_id: string;
  notification_type: string;
  in_app: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  enabled: boolean;
}

const NOTIFICATION_TYPES = [
  'vital_alert',
  'medication_reminder',
  'appointment',
  'ai_anomaly',
  'consent_request',
  'care_message',
  'custom',
] as const;

export const usePatientNotifications = () => {
  const [notifications, setNotifications] = useState<PatientNotification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.is_read && n.channel === 'in_app').length,
    [notifications]
  );

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('patient_notifications')
        .select('*')
        .eq('user_id', user.id)
        .eq('channel', 'in_app')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setNotifications((data as any[]) || []);
    } catch (e: any) {
      console.error('Failed to fetch notifications:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchPreferences = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id);
    setPreferences((data as any[]) || []);
  }, [user]);

  const markAsRead = useCallback(async (notificationId: string) => {
    const { error } = await supabase
      .from('patient_notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (!error) {
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n));
    }
  }, []);

  const markAllRead = useCallback(async () => {
    if (!user) return;
    const { error } = await supabase
      .from('patient_notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    }
  }, [user]);

  const updatePreference = useCallback(async (
    notificationType: string,
    channel: 'in_app' | 'email' | 'sms' | 'whatsapp' | 'enabled',
    value: boolean
  ) => {
    if (!user) return;

    const existing = preferences.find(p => p.notification_type === notificationType);

    if (existing) {
      const { error } = await supabase
        .from('notification_preferences')
        .update({ [channel]: value, updated_at: new Date().toISOString() })
        .eq('id', existing.id);

      if (!error) {
        setPreferences(prev => prev.map(p =>
          p.id === existing.id ? { ...p, [channel]: value } : p
        ));
      }
    } else {
      const newPref = {
        user_id: user.id,
        notification_type: notificationType,
        in_app: true,
        email: false,
        sms: false,
        whatsapp: false,
        enabled: true,
        [channel]: value,
      };
      const { data, error } = await supabase
        .from('notification_preferences')
        .insert(newPref)
        .select()
        .single();

      if (!error && data) {
        setPreferences(prev => [...prev, data as any]);
      }
    }
  }, [user, preferences]);

  // Initial fetch
  useEffect(() => {
    fetchNotifications();
    fetchPreferences();
  }, [fetchNotifications, fetchPreferences]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('patient-notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'patient_notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotif = payload.new as PatientNotification;
          if (newNotif.channel === 'in_app') {
            setNotifications(prev => [newNotif, ...prev].slice(0, 50));
            toast({
              title: newNotif.title,
              description: newNotif.body,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, toast]);

  return {
    notifications,
    preferences,
    unreadCount,
    loading,
    markAsRead,
    markAllRead,
    updatePreference,
    refetch: fetchNotifications,
    NOTIFICATION_TYPES,
  };
};
