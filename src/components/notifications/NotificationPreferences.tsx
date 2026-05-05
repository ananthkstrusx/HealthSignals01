import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Bell, Mail, MessageSquare, Phone } from 'lucide-react';
import { usePatientNotifications } from '@/hooks/usePatientNotifications';

const typeLabels: Record<string, { label: string; description: string }> = {
  vital_alert: { label: 'Vital Alerts', description: 'Threshold breaches and abnormal readings' },
  medication_reminder: { label: 'Medication Reminders', description: 'Scheduled medication notifications' },
  appointment: { label: 'Appointments', description: 'Upcoming and changed appointments' },
  ai_anomaly: { label: 'AI Anomalies', description: 'AI-detected health anomalies' },
  consent_request: { label: 'Consent Requests', description: 'Data access consent requests' },
  care_message: { label: 'Care Team Messages', description: 'Messages from your care team' },
  custom: { label: 'General', description: 'System and organizational notifications' },
};

const channels = [
  { key: 'in_app' as const, label: 'In-App', icon: Bell },
  { key: 'email' as const, label: 'Email', icon: Mail },
  { key: 'sms' as const, label: 'SMS', icon: Phone },
  { key: 'whatsapp' as const, label: 'WhatsApp', icon: MessageSquare },
];

export const NotificationPreferences: React.FC = () => {
  const { preferences, updatePreference, NOTIFICATION_TYPES } = usePatientNotifications();

  const getPreference = (type: string, channel: string) => {
    const pref = preferences.find(p => p.notification_type === type);
    if (!pref) return channel === 'in_app'; // default: in_app on, others off
    return pref[channel as keyof typeof pref] as boolean;
  };

  const isEnabled = (type: string) => {
    const pref = preferences.find(p => p.notification_type === type);
    return pref?.enabled ?? true;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Notification Preferences</CardTitle>
        <CardDescription className="text-xs">
          Choose how you receive notifications for each category. External channels (Email, SMS, WhatsApp) require configuration by your organization.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {NOTIFICATION_TYPES.map((type) => {
          const config = typeLabels[type] || { label: type, description: '' };
          const enabled = isEnabled(type);

          return (
            <div key={type} className="border border-border rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">{config.label}</Label>
                  <p className="text-xs text-muted-foreground">{config.description}</p>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(val) => updatePreference(type, 'enabled', val)}
                />
              </div>

              {enabled && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
                  {channels.map((ch) => (
                    <div key={ch.key} className="flex items-center gap-2">
                      <Switch
                        id={`${type}-${ch.key}`}
                        checked={getPreference(type, ch.key)}
                        onCheckedChange={(val) => updatePreference(type, ch.key, val)}
                        disabled={ch.key === 'in_app'} // in_app always on
                      />
                      <Label htmlFor={`${type}-${ch.key}`} className="text-xs flex items-center gap-1 cursor-pointer">
                        <ch.icon className="h-3 w-3" />
                        {ch.label}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
