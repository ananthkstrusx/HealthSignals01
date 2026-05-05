# Notifications

## Overview

The Forecura platform provides multi-channel notification capabilities including email, push notifications, SMS, and in-app notifications for alerts, reminders, and communication.

---

## Notification Channels

| Channel | Use Cases | Provider |
|---------|-----------|----------|
| Email | Reports, alerts, verification | Resend |
| Push | Real-time alerts, reminders | Capacitor Push |
| In-App | Activity feed, status updates | Supabase Realtime |
| SMS | Critical alerts, OTP | Twilio |

---

## Notification Types

| Type | Channels | Priority |
|------|----------|----------|
| `critical_alert` | Push, SMS, Email | Critical |
| `health_alert` | Push, In-App | High |
| `appointment_reminder` | Push, Email | Medium |
| `report_ready` | Email, In-App | Medium |
| `scan_complete` | In-App | Low |
| `marketing` | Email | Low |

---

## Implementation

### useNotifications Hook

```typescript
// src/hooks/useNotifications.ts
interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  metadata?: Record<string, any>;
}

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Load notifications
  useEffect(() => {
    if (!user) return;
    
    const loadNotifications = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      
      setNotifications(data || []);
      setUnreadCount(data?.filter(n => !n.read).length || 0);
    };
    
    loadNotifications();
    
    // Subscribe to new notifications
    const subscription = supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`
      }, (payload) => {
        setNotifications(prev => [payload.new as Notification, ...prev]);
        setUnreadCount(prev => prev + 1);
        
        // Show toast for new notification
        toast(payload.new.title, {
          description: payload.new.message
        });
      })
      .subscribe();
    
    return () => {
      subscription.unsubscribe();
    };
  }, [user]);
  
  const markAsRead = async (notificationId: string) => {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);
    
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };
  
  const markAllAsRead = async () => {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user?.id)
      .eq('read', false);
    
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };
  
  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead
  };
};
```

### Push Notification Setup

```typescript
// src/services/pushNotificationService.ts
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

export const initializePushNotifications = async (userId: string) => {
  if (!Capacitor.isNativePlatform()) return;
  
  // Request permission
  const permission = await PushNotifications.requestPermissions();
  
  if (permission.receive === 'granted') {
    // Register for push
    await PushNotifications.register();
    
    // Handle token
    PushNotifications.addListener('registration', async (token) => {
      // Store token in database
      await supabase.from('push_tokens').upsert({
        user_id: userId,
        token: token.value,
        platform: Capacitor.getPlatform(),
        updated_at: new Date().toISOString()
      });
    });
    
    // Handle received notification
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push received:', notification);
      // Handle foreground notification
    });
    
    // Handle notification tap
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('Push action:', action);
      // Navigate to relevant screen
    });
  }
};
```

---

## Edge Functions

### send-email

```typescript
// supabase/functions/send-email/index.ts
import { Resend } from 'resend';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

serve(async (req) => {
  const { to, subject, template, data } = await req.json();
  
  // Get email template
  const html = await renderTemplate(template, data);
  
  const { data: result, error } = await resend.emails.send({
    from: 'Forecura <noreply@forecura.com>',
    to,
    subject,
    html
  });
  
  if (error) {
    return new Response(JSON.stringify({ error }), { status: 500 });
  }
  
  // Log notification
  await logNotification('email', to, subject, result.id);
  
  return new Response(JSON.stringify({ success: true, id: result.id }));
});
```

### send-push-notification

```typescript
// supabase/functions/send-push-notification/index.ts
serve(async (req) => {
  const { userId, title, body, data } = await req.json();
  
  // Get user's push tokens
  const { data: tokens } = await supabase
    .from('push_tokens')
    .select('token, platform')
    .eq('user_id', userId);
  
  if (!tokens?.length) {
    return new Response(JSON.stringify({ error: 'No push tokens' }), { status: 404 });
  }
  
  // Send to each platform
  const results = await Promise.all(tokens.map(async (tokenInfo) => {
    if (tokenInfo.platform === 'ios') {
      return sendAPNS(tokenInfo.token, title, body, data);
    } else {
      return sendFCM(tokenInfo.token, title, body, data);
    }
  }));
  
  return new Response(JSON.stringify({ success: true, results }));
});
```

### send-multi-channel-message

```typescript
// supabase/functions/send-multi-channel-message/index.ts
serve(async (req) => {
  const { userId, type, title, message, channels, data } = await req.json();
  
  const results: Record<string, any> = {};
  
  // Get user preferences
  const { data: prefs } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  // Send to each enabled channel
  if (channels.includes('email') && prefs?.email_enabled) {
    results.email = await sendEmail(userId, title, message, data);
  }
  
  if (channels.includes('push') && prefs?.push_enabled) {
    results.push = await sendPush(userId, title, message, data);
  }
  
  if (channels.includes('sms') && prefs?.sms_enabled) {
    results.sms = await sendSMS(userId, message);
  }
  
  // Always create in-app notification
  await supabase.from('notifications').insert({
    user_id: userId,
    type,
    title,
    message,
    metadata: data
  });
  
  return new Response(JSON.stringify({ success: true, results }));
});
```

---

## Notification Preferences

### Database Schema

```sql
CREATE TABLE public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  
  -- Channel preferences
  email_enabled BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT true,
  sms_enabled BOOLEAN DEFAULT false,
  
  -- Type preferences
  critical_alerts BOOLEAN DEFAULT true,
  health_alerts BOOLEAN DEFAULT true,
  appointment_reminders BOOLEAN DEFAULT true,
  report_notifications BOOLEAN DEFAULT true,
  marketing_emails BOOLEAN DEFAULT false,
  
  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Push tokens
CREATE TABLE public.push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT NOT NULL, -- 'ios' | 'android'
  device_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(user_id, token)
);

-- Notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT false,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users_own_notifications" ON notifications
  FOR ALL USING (auth.uid() = user_id);
```

### Preferences UI

```typescript
// src/pages/settings/NotificationSettings.tsx
const NotificationSettings = () => {
  const { data: preferences, refetch } = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: async () => {
      const { data } = await supabase
        .from('notification_preferences')
        .select('*')
        .single();
      return data;
    }
  });
  
  const updatePreference = async (key: string, value: boolean) => {
    await supabase
      .from('notification_preferences')
      .upsert({ user_id: user.id, [key]: value });
    refetch();
  };
  
  return (
    <div className="space-y-6">
      <h2>Notification Settings</h2>
      
      {/* Channel Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ToggleSetting
            label="Email Notifications"
            description="Receive notifications via email"
            checked={preferences?.email_enabled}
            onChange={(v) => updatePreference('email_enabled', v)}
          />
          <ToggleSetting
            label="Push Notifications"
            description="Receive push notifications on your device"
            checked={preferences?.push_enabled}
            onChange={(v) => updatePreference('push_enabled', v)}
          />
          <ToggleSetting
            label="SMS Notifications"
            description="Receive critical alerts via SMS"
            checked={preferences?.sms_enabled}
            onChange={(v) => updatePreference('sms_enabled', v)}
          />
        </CardContent>
      </Card>
      
      {/* Notification Types */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Types</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ToggleSetting
            label="Health Alerts"
            description="Alerts about abnormal health readings"
            checked={preferences?.health_alerts}
            onChange={(v) => updatePreference('health_alerts', v)}
          />
          <ToggleSetting
            label="Appointment Reminders"
            description="Reminders for upcoming appointments"
            checked={preferences?.appointment_reminders}
            onChange={(v) => updatePreference('appointment_reminders', v)}
          />
          <ToggleSetting
            label="Report Ready"
            description="Notifications when reports are ready"
            checked={preferences?.report_notifications}
            onChange={(v) => updatePreference('report_notifications', v)}
          />
        </CardContent>
      </Card>
      
      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Quiet Hours</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ToggleSetting
            label="Enable Quiet Hours"
            description="Pause non-critical notifications during set hours"
            checked={preferences?.quiet_hours_enabled}
            onChange={(v) => updatePreference('quiet_hours_enabled', v)}
          />
          {preferences?.quiet_hours_enabled && (
            <div className="flex gap-4">
              <TimeInput
                label="Start"
                value={preferences?.quiet_hours_start}
                onChange={(v) => updatePreference('quiet_hours_start', v)}
              />
              <TimeInput
                label="End"
                value={preferences?.quiet_hours_end}
                onChange={(v) => updatePreference('quiet_hours_end', v)}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
```

---

## Notification Bell Component

```typescript
// src/components/notifications/NotificationBell.tsx
export const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="flex items-center justify-between p-4 border-b">
          <h4 className="font-semibold">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No notifications
            </div>
          ) : (
            notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onRead={() => markAsRead(notification.id)}
              />
            ))
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};
```

---

## Email Templates

### Health Alert Template

```html
<!-- templates/health-alert.html -->
<!DOCTYPE html>
<html>
<head>
  <style>
    .alert-box { 
      background: #FEF2F2; 
      border-left: 4px solid #EF4444; 
      padding: 16px; 
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Health Alert</h1>
    <div class="alert-box">
      <h2>{{alertTitle}}</h2>
      <p>{{alertMessage}}</p>
    </div>
    <p>Recorded at: {{timestamp}}</p>
    <a href="{{dashboardUrl}}">View in Forecura</a>
  </div>
</body>
</html>
```

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `NotificationBell` | `src/components/notifications/NotificationBell.tsx` | Header notification icon |
| `NotificationItem` | `src/components/notifications/NotificationItem.tsx` | Single notification |
| `NotificationList` | `src/components/notifications/NotificationList.tsx` | Full notification list |
| `NotificationSettings` | `src/pages/settings/NotificationSettings.tsx` | Preferences UI |

---

## Related Documentation

- [Authentication](./authentication-authorization.md)
- [Edge Functions Catalog](../09-edge-functions/)
- [Mobile Native](../08-mobile-native/)
