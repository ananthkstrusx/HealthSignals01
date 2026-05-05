
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Mail, MessageSquare, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface NotificationSettings {
  id?: string;
  appointment_id: string;
  notification_type: string;
  notification_timing: string;
  recipient_contact: string;
  message_content?: string;
  status?: string;
  sent_at?: string;
  created_at?: string;
  updated_at?: string;
}

interface AppointmentNotificationManagerProps {
  appointmentId: string;
  appointmentDateTime: string;
  userEmail: string;
  userPhone?: string;
}

export const AppointmentNotificationManager: React.FC<AppointmentNotificationManagerProps> = ({
  appointmentId,
  appointmentDateTime,
  userEmail,
  userPhone,
}) => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<NotificationSettings[]>([]);
  const [loading, setLoading] = useState(false);
  const [preferences, setPreferences] = useState({
    email_enabled: true,
    sms_enabled: Boolean(userPhone),
    push_enabled: true,
    reminder_minutes: 30,
  });

  useEffect(() => {
    loadNotificationSettings();
  }, [appointmentId]);

  const loadNotificationSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No authenticated user found');
        return;
      }

      // Try to fetch existing notification settings
      const { data, error } = await supabase
        .from('appointment_notifications')
        .select('*')
        .eq('appointment_id', appointmentId);

      if (error) {
        console.log('Could not fetch notification settings:', error.message);
        return;
      }

      if (data && data.length > 0) {
        setSettings(data);
      }
    } catch (error) {
      console.log('Error loading notification settings:', error);
    }
  };

  const saveNotificationSettings = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: 'Error',
          description: 'User not authenticated',
          variant: 'destructive',
        });
        return;
      }

      const notifications = [];

      if (preferences.email_enabled) {
        notifications.push({
          appointment_id: appointmentId,
          notification_type: 'email',
          notification_timing: `${preferences.reminder_minutes}_minutes_before`,
          recipient_contact: userEmail,
          message_content: `Reminder: You have an appointment in ${preferences.reminder_minutes} minutes.`,
          status: 'pending'
        });
      }

      if (preferences.sms_enabled && userPhone) {
        notifications.push({
          appointment_id: appointmentId,
          notification_type: 'sms',
          notification_timing: `${preferences.reminder_minutes}_minutes_before`,
          recipient_contact: userPhone,
          message_content: `Reminder: You have an appointment in ${preferences.reminder_minutes} minutes.`,
          status: 'pending'
        });
      }

      if (preferences.push_enabled) {
        notifications.push({
          appointment_id: appointmentId,
          notification_type: 'push',
          notification_timing: `${preferences.reminder_minutes}_minutes_before`,
          recipient_contact: user.email || userEmail,
          message_content: `Reminder: You have an appointment in ${preferences.reminder_minutes} minutes.`,
          status: 'pending'
        });
      }

      if (notifications.length > 0) {
        const { error } = await supabase
          .from('appointment_notifications')
          .upsert(notifications, {
            onConflict: 'appointment_id,notification_type'
          });

        if (error) {
          console.error('Error saving notification settings:', error);
          toast({
            title: 'Warning',
            description: 'Could not save notification settings to database',
            variant: 'destructive',
          });
          return;
        }
      }

      toast({
        title: 'Settings Saved',
        description: 'Your notification preferences have been updated',
      });

      loadNotificationSettings();
    } catch (error) {
      console.error('Error saving notification settings:', error);
      toast({
        title: 'Warning',
        description: 'Could not save notification settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = (key: keyof typeof preferences, value: any) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Bell className="h-4 w-4" />
          Appointment Notifications
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              Send reminders to {userEmail}
            </p>
          </div>
          <Switch
            checked={Boolean(preferences.email_enabled)}
            onCheckedChange={(checked) => updatePreference('email_enabled', checked)}
          />
        </div>

        {userPhone && (
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                SMS Notifications
              </Label>
              <p className="text-sm text-muted-foreground">
                Send text messages to {userPhone}
              </p>
            </div>
            <Switch
              checked={Boolean(preferences.sms_enabled)}
              onCheckedChange={(checked) => updatePreference('sms_enabled', checked)}
            />
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Push Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              Browser notifications
            </p>
          </div>
          <Switch
            checked={Boolean(preferences.push_enabled)}
            onCheckedChange={(checked) => updatePreference('push_enabled', checked)}
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Reminder Time
          </Label>
          <Select
            value={preferences.reminder_minutes.toString()}
            onValueChange={(value) => updatePreference('reminder_minutes', parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15 minutes before</SelectItem>
              <SelectItem value="30">30 minutes before</SelectItem>
              <SelectItem value="60">1 hour before</SelectItem>
              <SelectItem value="120">2 hours before</SelectItem>
              <SelectItem value="1440">1 day before</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={saveNotificationSettings}
          disabled={loading}
          size="sm"
          className="w-full"
        >
          {loading ? 'Saving...' : 'Save Notification Settings'}
        </Button>
      </CardContent>
    </Card>
  );
};
