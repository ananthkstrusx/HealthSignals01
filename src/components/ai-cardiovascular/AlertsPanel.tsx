import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  AlertTriangle, 
  CheckCircle,
  Bell,
  Settings,
  Clock,
  Heart,
  Activity,
  Zap,
  X
} from 'lucide-react';

interface Alert {
  id: string;
  type: 'red' | 'yellow' | 'green';
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
  actionRequired: boolean;
  relatedMetric: string;
  confidence: number;
}

interface AlertSettings {
  enabled: boolean;
  criticalAlerts: boolean;
  moderateAlerts: boolean;
  informationalAlerts: boolean;
  realTimeMonitoring: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

export const AlertsPanel: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: '1',
      type: 'red',
      title: 'Critical: Irregular Heart Rhythm Detected',
      message: 'AI analysis indicates possible atrial fibrillation with 92% confidence. Immediate medical evaluation recommended.',
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      acknowledged: false,
      actionRequired: true,
      relatedMetric: 'ECG Analysis',
      confidence: 92
    },
    {
      id: '2',
      type: 'yellow',
      title: 'Elevated Blood Pressure Variability',
      message: 'Blood pressure variability (8.5 mmHg) is above normal range. Monitor closely and consider lifestyle modifications.',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      acknowledged: false,
      actionRequired: false,
      relatedMetric: 'Vitals',
      confidence: 78
    },
    {
      id: '3',
      type: 'yellow',
      title: 'HbA1c Trend Increasing',
      message: 'HbA1c has increased from 7.0% to 7.2% over the past month. Consider dietary adjustments and glucose monitoring.',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      acknowledged: true,
      actionRequired: false,
      relatedMetric: 'Biomarkers',
      confidence: 85
    },
    {
      id: '4',
      type: 'green',
      title: 'Heart Rate Variability Improving',
      message: 'HRV has shown consistent improvement over the past 2 weeks. Current stress levels are well-managed.',
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      acknowledged: true,
      actionRequired: false,
      relatedMetric: 'HRV Analysis',
      confidence: 94
    }
  ]);

  const [alertSettings, setAlertSettings] = useState<AlertSettings>({
    enabled: true,
    criticalAlerts: true,
    moderateAlerts: true,
    informationalAlerts: false,
    realTimeMonitoring: true,
    emailNotifications: true,
    pushNotifications: false
  });

  const acknowledgeAlert = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, acknowledged: true } : alert
    ));
  };

  const dismissAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'red':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'yellow':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'green':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'red':
        return 'bg-red-50 border-red-200';
      case 'yellow':
        return 'bg-yellow-50 border-yellow-200';
      case 'green':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'red':
        return 'Critical';
      case 'yellow':
        return 'Warning';
      case 'green':
        return 'Info';
      default:
        return 'Alert';
    }
  };

  const unacknowledgedAlerts = alerts.filter(alert => !alert.acknowledged);
  const criticalAlerts = alerts.filter(alert => alert.type === 'red');

  return (
    <div className="space-y-6">
      {/* Alert Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-red-600">
                  {criticalAlerts.length}
                </div>
                <div className="text-sm text-muted-foreground">Critical Alerts</div>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-yellow-600">
                  {alerts.filter(a => a.type === 'yellow').length}
                </div>
                <div className="text-sm text-muted-foreground">Warnings</div>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {unacknowledgedAlerts.length}
                </div>
                <div className="text-sm text-muted-foreground">Unacknowledged</div>
              </div>
              <Bell className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Alert Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Enable Alerts</label>
                <Switch 
                  checked={alertSettings.enabled}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, enabled: checked }))
                  }
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Critical Alerts</label>
                <Switch 
                  checked={alertSettings.criticalAlerts}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, criticalAlerts: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Moderate Alerts</label>
                <Switch 
                  checked={alertSettings.moderateAlerts}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, moderateAlerts: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Informational Alerts</label>
                <Switch 
                  checked={alertSettings.informationalAlerts}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, informationalAlerts: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Real-time Monitoring</label>
                <Switch 
                  checked={alertSettings.realTimeMonitoring}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, realTimeMonitoring: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Email Notifications</label>
                <Switch 
                  checked={alertSettings.emailNotifications}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, emailNotifications: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Push Notifications</label>
                <Switch 
                  checked={alertSettings.pushNotifications}
                  onCheckedChange={(checked) => 
                    setAlertSettings(prev => ({ ...prev, pushNotifications: checked }))
                  }
                  disabled={!alertSettings.enabled}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-united-navy dark:text-united-gold" />
              Active Alerts
            </span>
            <Badge variant="outline">
              {alerts.length} Total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-green-700 mb-2">All Clear!</h3>
              <p className="text-muted-foreground">
                No active cardiovascular alerts at this time.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map(alert => (
                <div 
                  key={alert.id}
                  className={`border rounded-lg p-4 ${getAlertColor(alert.type)} ${
                    alert.acknowledged ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {getAlertIcon(alert.type)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{alert.title}</h4>
                          <Badge variant="outline" className="text-xs">
                            {getTypeLabel(alert.type)}
                          </Badge>
                          {alert.actionRequired && (
                            <Badge variant="destructive" className="text-xs">
                              Action Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {alert.message}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(alert.timestamp).toLocaleString()}
                          </span>
                          <span>Confidence: {alert.confidence}%</span>
                          <span>{alert.relatedMetric}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!alert.acknowledged && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => acknowledgeAlert(alert.id)}
                        >
                          Acknowledge
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => dismissAlert(alert.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};