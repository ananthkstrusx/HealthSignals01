import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, AlertCircle, Info, TrendingDown, CheckCircle, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface MonitoringAlert {
  id: string;
  alertType: 'sensitivity_drop' | 'specificity_drop' | 'score_distribution_drift' | 'site_variance';
  severity: 'info' | 'warning' | 'critical';
  condition: string;
  testSetName: string;
  metricName: string;
  baselineValue: number;
  currentValue: number;
  changeMagnitude: number;
  message: string;
  recommendation: string;
  createdAt: string;
  acknowledged: boolean;
  resolved: boolean;
}

interface MonitoringAlertsPanelProps {
  alerts: MonitoringAlert[];
  onAcknowledge?: (alertId: string) => void;
  onResolve?: (alertId: string, notes: string) => void;
}

export const MonitoringAlertsPanel: React.FC<MonitoringAlertsPanelProps> = ({
  alerts,
  onAcknowledge,
  onResolve
}) => {
  const { toast } = useToast();

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-amber-600" />;
      default:
        return <Info className="h-5 w-5 text-blue-600" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-amber-50 border-amber-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const handleAcknowledge = (alertId: string) => {
    onAcknowledge?.(alertId);
    toast({
      title: "Alert Acknowledged",
      description: "The alert has been marked as acknowledged."
    });
  };

  const handleResolve = (alertId: string) => {
    onResolve?.(alertId, 'Resolved by user');
    toast({
      title: "Alert Resolved",
      description: "The alert has been marked as resolved."
    });
  };

  const unresolvedAlerts = alerts.filter(a => !a.resolved);
  const resolvedAlerts = alerts.filter(a => a.resolved);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Performance Monitoring Alerts</CardTitle>
          <CardDescription>
            Automated alerts for sensitivity/specificity drift and distribution changes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {unresolvedAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
              <p>No active alerts. All metrics within normal ranges.</p>
            </div>
          ) : (
            unresolvedAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 rounded-lg border ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start gap-3">
                  {getSeverityIcon(alert.severity)}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-semibold">
                          {alert.condition} - {alert.metricName}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Test Set: {alert.testSetName} • {new Date(alert.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Badge variant={alert.severity === 'critical' ? 'destructive' : 'secondary'}>
                        {alert.severity.toUpperCase()}
                      </Badge>
                    </div>

                    {/* Metric Change */}
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingDown className="h-4 w-4 text-red-500" />
                      <span>
                        {alert.baselineValue.toFixed(1)}% → {alert.currentValue.toFixed(1)}% 
                        {' '}(Δ {alert.changeMagnitude > 0 ? '+' : ''}{alert.changeMagnitude.toFixed(1)}%)
                      </span>
                    </div>

                    {/* Message */}
                    <div className="text-sm">{alert.message}</div>

                    {/* Recommendation */}
                    {alert.recommendation && (
                      <div className="text-sm p-2 bg-white/50 rounded border">
                        <strong>Recommendation:</strong> {alert.recommendation}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 mt-3">
                      {!alert.acknowledged && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAcknowledge(alert.id)}
                        >
                          Acknowledge
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleResolve(alert.id)}
                      >
                        Resolve
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Resolved Alerts (collapsed) */}
          {resolvedAlerts.length > 0 && (
            <div className="pt-4 border-t">
              <div className="text-sm text-muted-foreground mb-2">
                {resolvedAlerts.length} resolved alert(s)
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};