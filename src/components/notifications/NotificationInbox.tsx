import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Check, CheckCheck, Filter } from 'lucide-react';
import { usePatientNotifications, PatientNotification } from '@/hooks/usePatientNotifications';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

const severityConfig: Record<string, { label: string; class: string }> = {
  info: { label: 'Info', class: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200' },
  warning: { label: 'Warning', class: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-200' },
  critical: { label: 'Critical', class: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-200' },
};

const typeLabels: Record<string, string> = {
  vital_alert: 'Vital Alert',
  medication_reminder: 'Medication',
  appointment: 'Appointment',
  ai_anomaly: 'AI Anomaly',
  consent_request: 'Consent',
  care_message: 'Care Team',
  custom: 'General',
};

export const NotificationInbox: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllRead, loading } = usePatientNotifications();
  const [filterType, setFilterType] = useState<string>('all');
  const [filterRead, setFilterRead] = useState<string>('all');

  const filtered = notifications.filter(n => {
    if (filterType !== 'all' && n.notification_type !== filterType) return false;
    if (filterRead === 'unread' && n.is_read) return false;
    if (filterRead === 'read' && !n.is_read) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Notification Inbox</h2>
          {unreadCount > 0 && (
            <Badge variant="destructive" className="text-xs">{unreadCount} unread</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[140px] h-8 text-xs">
              <Filter className="h-3 w-3 mr-1" />
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {Object.entries(typeLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterRead} onValueChange={setFilterRead}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="read">Read</SelectItem>
            </SelectContent>
          </Select>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={markAllRead}>
              <CheckCheck className="h-3 w-3 mr-1" /> Mark all read
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Bell className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No notifications found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <Card
              key={n.id}
              className={cn(
                'transition-colors cursor-pointer hover:shadow-sm',
                !n.is_read && 'border-primary/30 bg-primary/5'
              )}
              onClick={() => { if (!n.is_read) markAsRead(n.id); }}
            >
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  <div className={cn('mt-1 rounded-full w-2.5 h-2.5 shrink-0', !n.is_read ? 'bg-primary' : 'bg-muted')} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-foreground">{n.title}</span>
                      <Badge variant="outline" className="text-[10px] h-5">
                        {typeLabels[n.notification_type] || n.notification_type}
                      </Badge>
                      <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full border', severityConfig[n.severity]?.class || severityConfig.info.class)}>
                        {n.severity}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{n.body}</p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                      <span>{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</span>
                      <span className="opacity-50">•</span>
                      <span>{n.source_module}</span>
                    </div>
                  </div>
                  {!n.is_read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0"
                      onClick={(e) => { e.stopPropagation(); markAsRead(n.id); }}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
