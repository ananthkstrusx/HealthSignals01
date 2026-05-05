
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useThresholdAlerts } from '@/hooks/useThresholdAlerts';

const ThresholdAlertsTab: React.FC = () => {
  const { alerts, loading, acknowledgeAlert } = useThresholdAlerts();

  if (loading) {
    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardContent className="text-center py-8 text-united-navy">
          Loading alerts...
        </CardContent>
      </Card>
    );
  }

  if (alerts.length === 0) {
    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardContent className="text-center py-8 text-muted-foreground">
          <CheckCircle className="h-12 w-12 mx-auto mb-4 text-united-gold" />
          <p className="text-united-navy font-medium">No active threshold alerts.</p>
          <p className="text-sm">All patient parameters are within configured ranges.</p>
        </CardContent>
      </Card>
    );
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge className="bg-amber-500 text-white">High</Badge>;
      case 'medium':
        return <Badge className="bg-united-gold text-white">Medium</Badge>;
      default:
        return <Badge className="bg-united-blue text-white">Low</Badge>;
    }
  };

  const getAlertIcon = (severity: string) => {
    return <AlertTriangle className={`h-4 w-4 ${
      severity === 'critical' ? 'text-red-500' : 
      severity === 'high' ? 'text-orange-500' : 
      'text-yellow-500'
    }`} />;
  };

  return (
    <div className="space-y-4">
      {alerts.map((alert) => (
        <Card key={alert.id} className={`border-l-4 border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10 ${
          alert.severity === 'critical' ? 'border-l-red-500' :
          alert.severity === 'high' ? 'border-l-amber-500' :
          'border-l-united-gold'
        }`}>
          <CardHeader className="pb-3 bg-united-blue-muted/10 border-b border-united-blue-light/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getAlertIcon(alert.severity)}
                <CardTitle className="text-lg text-united-navy">
                  {alert.parameter_name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} Alert
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {getSeverityBadge(alert.severity)}
                {alert.acknowledged && (
                  <Badge variant="outline" className="border-united-gold text-united-gold">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Acknowledged
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
              <div>
                <span className="font-medium">Measured Value:</span>
                <div className="text-lg font-semibold">{alert.measured_value}</div>
              </div>
              <div>
                <span className="font-medium">Expected Range:</span>
                <div>
                  {alert.threshold_min && alert.threshold_max 
                    ? `${alert.threshold_min} - ${alert.threshold_max}`
                    : alert.threshold_min 
                      ? `≥ ${alert.threshold_min}`
                      : `≤ ${alert.threshold_max}`
                  }
                </div>
              </div>
              <div>
                <span className="font-medium">Alert Type:</span>
                <div className="capitalize">{alert.alert_type.replace('_', ' ')}</div>
              </div>
              <div>
                <span className="font-medium">Created:</span>
                <div>{new Date(alert.created_at).toLocaleString()}</div>
              </div>
            </div>

            {!alert.acknowledged && (
              <Button 
                onClick={() => acknowledgeAlert(alert.id)}
                variant="outline" 
                size="sm" 
                className="flex items-center gap-1 border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
              >
                <CheckCircle className="h-3 w-3" />
                Acknowledge Alert
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default ThresholdAlertsTab;
