import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, AlertTriangle, Info, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';

export const AdminNotificationNode: React.FC = () => {
  const { fetchNotifications, createNotification } = useAIBVM();
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadNotifications();
    // Set up periodic check for new alerts
    const interval = setInterval(() => {
      checkForAlerts();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkForAlerts = async () => {
    // This would typically check validation metrics, sync status, etc.
    // For demo purposes, we'll create sample alerts
    const alertTypes = [
      {
        type: 'quality_alert',
        severity: 'warning' as const,
        title: 'Quality Control Alert',
        message: 'Multiple failed quality checks detected for heart rate measurements'
      },
      {
        type: 'sync_failure',
        severity: 'critical' as const,
        title: 'Sync Failure',
        message: 'Cloud synchronization failed for the last 3 attempts'
      },
      {
        type: 'outlier_detection',
        severity: 'warning' as const,
        title: 'Outlier Detection',
        message: 'Statistical outliers detected in hemoglobin measurements'
      },
      {
        type: 'model_drift',
        severity: 'info' as const,
        title: 'Model Performance',
        message: 'AI model performance monitoring: All systems nominal'
      }
    ];

    // Randomly generate an alert (10% chance)
    if (Math.random() < 0.1) {
      const randomAlert = alertTypes[Math.floor(Math.random() * alertTypes.length)];
      
      try {
        await createNotification({
          notification_type: randomAlert.type,
          severity: randomAlert.severity,
          title: randomAlert.title,
          message: randomAlert.message,
          sent_to: ['admin@forecura.ai', 'asubramanian@trustr.ai']
        });
        
        loadNotifications();
      } catch (error) {
        console.error('Error creating notification:', error);
      }
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'info':
        return <Info className="h-4 w-4 text-blue-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      'critical': 'bg-red-100 text-red-800',
      'warning': 'bg-yellow-100 text-yellow-800',
      'info': 'bg-blue-100 text-blue-800'
    };
    return colors[severity] || 'bg-gray-100 text-gray-800';
  };

  const markAsRead = async (notificationId: string) => {
    // In a real implementation, this would update the notification
    setNotifications(notifications.map((n: any) => 
      n.id === notificationId ? { ...n, is_read: true } : n
    ));
  };

  const unreadCount = notifications.filter((n: any) => !n.is_read).length;
  const criticalCount = notifications.filter((n: any) => n.severity === 'critical').length;

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Node 7: Admin Notifications & Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>Inputs:</strong> Dashboard Alerts, Validation Metrics, System Events
            </div>
            <div>
              <strong>Processing:</strong> Real-time monitoring, Alert prioritization, Escalation rules
            </div>
            <div>
              <strong>Outputs:</strong> Email/Push Notifications, Alert Dashboard, Study Monitor Updates
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alert Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Alerts</p>
                <p className="text-2xl font-bold">{notifications.length}</p>
              </div>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Unread</p>
                <p className="text-2xl font-bold text-blue-600">{unreadCount}</p>
              </div>
              <Mail className="h-4 w-4 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold text-red-600">{criticalCount}</p>
              </div>
              <AlertCircle className="h-4 w-4 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">System Status</p>
                <p className="text-lg font-bold text-green-600">Operational</p>
              </div>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Active Notifications
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadNotifications}
                  disabled={isLoading}
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Refresh
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={checkForAlerts}
                >
                  Test Alert
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {notifications.map((notification: any) => (
                <div 
                  key={notification.id} 
                  className={`p-3 border rounded-lg space-y-2 ${
                    !notification.is_read ? 'bg-blue-50 border-blue-200' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getSeverityIcon(notification.severity)}
                      <div className="font-medium text-sm">{notification.title}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getSeverityColor(notification.severity)}>
                        {notification.severity}
                      </Badge>
                      {!notification.is_read && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markAsRead(notification.id)}
                          className="h-6 px-2 text-xs"
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {notification.message}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div>Type: {notification.notification_type}</div>
                    <div>{new Date(notification.created_at).toLocaleString()}</div>
                  </div>
                  {notification.study_id && (
                    <div className="text-xs text-muted-foreground">
                      Study: {notification.study_id}
                    </div>
                  )}
                  {notification.sent_to && notification.sent_to.length > 0 && (
                    <div className="text-xs text-muted-foreground">
                      Sent to: {notification.sent_to.join(', ')}
                    </div>
                  )}
                </div>
              ))}
              {notifications.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  {isLoading ? 'Loading notifications...' : 'No notifications yet'}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Alert Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Alert Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div className="font-medium text-sm">Quality Control Alerts</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Alert when measurement quality flags exceed 20% failure rate
                </div>
                <Badge variant="outline">Enabled</Badge>
              </div>

              <div className="p-3 border rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div className="font-medium text-sm">Sync Failure Alerts</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Alert when cloud sync fails 3 consecutive times
                </div>
                <Badge variant="outline">Enabled</Badge>
              </div>

              <div className="p-3 border rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div className="font-medium text-sm">Outlier Detection</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Alert when statistical outliers exceed 5% of measurements
                </div>
                <Badge variant="outline">Enabled</Badge>
              </div>

              <div className="p-3 border rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div className="font-medium text-sm">Model Drift Monitoring</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Alert when AI model performance degrades beyond thresholds
                </div>
                <Badge variant="outline">Enabled</Badge>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm font-medium text-blue-900">
                  Notification Recipients
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  • asubramanian@trustr.ai<br/>
                  • asubramanian@forecura.ai<br/>
                  • study-monitors@forecura.ai
                </div>
              </div>

              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="text-sm font-medium text-yellow-900">
                  Escalation Policy
                </div>
                <div className="text-xs text-yellow-700 mt-1">
                  Critical alerts: Immediate email + SMS<br/>
                  Warning alerts: Email within 15 minutes<br/>
                  Info alerts: Daily digest
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};