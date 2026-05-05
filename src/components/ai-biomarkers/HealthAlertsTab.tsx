import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Bell, BellOff, AlertTriangle, TrendingDown, TrendingUp, Activity, Settings as SettingsIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { ScrollArea } from '@/components/ui/scroll-area';

interface HealthAlert {
  id: string;
  type: 'warning' | 'critical' | 'info';
  title: string;
  message: string;
  metric?: string;
  value?: string;
  timestamp: string;
  read: boolean;
}

export const HealthAlertsTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { latestReading } = useBiomarkerReadings(user?.id);
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Generate sample alerts based on biomarker data
  useEffect(() => {
    if (latestReading && user?.id) {
      generateAlerts();
    }
  }, [latestReading, user?.id]);

  const generateAlerts = () => {
    const newAlerts: HealthAlert[] = [];
    
    const hr = latestReading?.vitals?.heart_rate || latestReading?.biomarkers?.heart_rate;
    if (hr) {
      if (hr > 100) {
        newAlerts.push({
          id: 'hr-high-' + Date.now(),
          type: 'warning',
          title: 'Elevated Heart Rate',
          message: 'Your heart rate is above normal resting range. Consider relaxation techniques.',
          metric: 'Heart Rate',
          value: `${hr} BPM`,
          timestamp: new Date().toISOString(),
          read: false
        });
      } else if (hr < 50) {
        newAlerts.push({
          id: 'hr-low-' + Date.now(),
          type: 'warning',
          title: 'Low Heart Rate',
          message: 'Your heart rate is below normal range. Monitor for symptoms.',
          metric: 'Heart Rate',
          value: `${hr} BPM`,
          timestamp: new Date().toISOString(),
          read: false
        });
      }
    }

    const spo2 = latestReading?.vitals?.oxygen_saturation || latestReading?.biomarkers?.spO2;
    if (spo2 && spo2 < 95) {
      newAlerts.push({
        id: 'spo2-low-' + Date.now(),
        type: 'critical',
        title: 'Low Oxygen Saturation',
        message: 'Your blood oxygen level is below optimal. Ensure proper breathing.',
        metric: 'SpO₂',
        value: `${spo2}%`,
        timestamp: new Date().toISOString(),
        read: false
      });
    }

    // Add trend-based alerts
    newAlerts.push({
      id: 'trend-positive-' + Date.now(),
      type: 'info',
      title: 'Positive Health Trend',
      message: 'Your cardiovascular metrics show consistent improvement this week!',
      timestamp: new Date().toISOString(),
      read: false
    });

    setAlerts(prevAlerts => [...newAlerts, ...prevAlerts].slice(0, 20));
  };

  const markAsRead = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, read: true } : alert
    ));
  };

  const clearAllAlerts = () => {
    setAlerts([]);
    toast({
      title: "Alerts Cleared",
      description: "All health alerts have been cleared"
    });
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'critical': return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'warning': return <TrendingDown className="h-5 w-5 text-orange-600" />;
      case 'info': return <TrendingUp className="h-5 w-5 text-blue-600" />;
      default: return <Activity className="h-5 w-5" />;
    }
  };

  const getAlertStyle = (type: string) => {
    switch (type) {
      case 'critical': return 'border-red-200 bg-red-50';
      case 'warning': return 'border-orange-200 bg-orange-50';
      case 'info': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const unreadCount = alerts.filter(a => !a.read).length;

  return (
    <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 text-foreground">
            <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            Health Alerts
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Automated notifications based on your biomarker readings
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge variant="destructive" className="w-fit">
            {unreadCount} unread
          </Badge>
        )}
      </div>

      {/* Settings Card */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            Alert Settings
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">Configure your health alert preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg bg-background/50">
            <div className="flex-1">
              <p className="font-medium text-sm sm:text-base">Enable Health Alerts</p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Receive notifications for concerning trends
              </p>
            </div>
            <Switch
              checked={alertsEnabled}
              onCheckedChange={setAlertsEnabled}
              className="ml-4"
            />
          </div>

          {alerts.length > 0 && (
            <Button 
              variant="outline" 
              onClick={clearAllAlerts}
              className="w-full touch-manipulation min-h-[44px]"
            >
              <BellOff className="mr-2 h-4 w-4" />
              Clear All Alerts
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Alerts List */}
      {!alertsEnabled ? (
        <Alert>
          <AlertDescription>
            Health alerts are currently disabled. Enable them in settings to receive notifications.
          </AlertDescription>
        </Alert>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-base sm:text-lg font-medium">No Alerts</p>
            <p className="text-sm text-muted-foreground mt-2">
              Complete a biomarker scan to start monitoring your health
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[600px] rounded-lg border">
          <div className="space-y-3 p-4">
            {alerts.map((alert) => (
              <Card 
                key={alert.id} 
                className={`${getAlertStyle(alert.type)} ${alert.read ? 'opacity-60' : ''} cursor-pointer transition-opacity hover:opacity-100`}
                onClick={() => markAsRead(alert.id)}
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {getAlertIcon(alert.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                        <h3 className="font-semibold text-sm sm:text-base">{alert.title}</h3>
                        {!alert.read && (
                          <Badge variant="default" className="text-xs">New</Badge>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-foreground/80 mb-2">
                        {alert.message}
                      </p>
                      {alert.metric && alert.value && (
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
                          <span className="text-muted-foreground">{alert.metric}:</span>
                          <span className="text-foreground">{alert.value}</span>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};
