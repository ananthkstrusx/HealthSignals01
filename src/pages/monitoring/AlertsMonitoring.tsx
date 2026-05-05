import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Bell, BellOff, CheckCircle, Clock, RefreshCw, TrendingDown, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface MonitoringAlert {
  id: string;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  device_id?: string;
  biomarker_name?: string;
  message: string;
  acknowledged_by?: string;
  acknowledged_at?: string;
  resolved_at?: string;
  created_at: string;
}

const AlertsMonitoring = () => {
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);
  const [filter, setFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadAlerts();
  }, [filter]);

  const loadAlerts = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('monitoring_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filter === 'unresolved') {
        query = query.is('resolved_at', null);
      } else if (filter === 'critical') {
        query = query.eq('severity', 'critical').is('resolved_at', null);
      }

      const { data, error } = await query;
      if (error) throw error;
      setAlerts((data || []) as MonitoringAlert[]);
    } catch (error) {
      console.error("Error loading alerts:", error);
      toast.error("Failed to load alerts");
    } finally {
      setIsLoading(false);
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('monitoring_alerts')
        .update({ 
          acknowledged_by: user?.id,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', alertId);

      if (error) throw error;
      toast.success("Alert acknowledged");
      loadAlerts();
    } catch (error) {
      console.error("Error acknowledging alert:", error);
      toast.error("Failed to acknowledge alert");
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('monitoring_alerts')
        .update({ resolved_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) throw error;
      toast.success("Alert resolved");
      loadAlerts();
    } catch (error) {
      console.error("Error resolving alert:", error);
      toast.error("Failed to resolve alert");
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'warning': return <Bell className="h-5 w-5 text-yellow-500" />;
      default: return <Bell className="h-5 w-5 text-blue-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, "destructive" | "secondary" | "default"> = {
      critical: 'destructive',
      warning: 'secondary',
      info: 'default',
    };
    return <Badge variant={variants[severity] || 'default'}>{severity}</Badge>;
  };

  const getAlertTypeIcon = (type: string) => {
    switch (type) {
      case 'device_offline': return <WifiOff className="h-4 w-4" />;
      case 'bias_threshold': return <TrendingDown className="h-4 w-4" />;
      case 'calibration_overdue': return <Clock className="h-4 w-4" />;
      case 'certificate_expiring': return <AlertTriangle className="h-4 w-4" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const stats = {
    total: alerts.length,
    critical: alerts.filter(a => a.severity === 'critical' && !a.resolved_at).length,
    warning: alerts.filter(a => a.severity === 'warning' && !a.resolved_at).length,
    unacknowledged: alerts.filter(a => !a.acknowledged_at && !a.resolved_at).length,
  };

  // Generate sample alerts for demonstration
  const generateSampleAlerts = async () => {
    const sampleAlerts = [
      { alert_type: 'device_offline', severity: 'warning', message: 'Multi-parameter monitor in ICU-5 has been offline for 10 minutes' },
      { alert_type: 'bias_threshold', severity: 'critical', message: 'SpO2 bias threshold exceeded: mean bias = 3.2% (threshold: 2%)' },
      { alert_type: 'calibration_overdue', severity: 'info', message: 'Glucose meter #GH-1234 calibration overdue by 15 days' },
      { alert_type: 'certificate_expiring', severity: 'warning', message: 'Device certificate expiring in 14 days for ECG Monitor #EC-5678' },
    ];

    try {
      const { error } = await supabase
        .from('monitoring_alerts')
        .insert(sampleAlerts);

      if (error) throw error;
      toast.success("Sample alerts generated");
      loadAlerts();
    } catch (error) {
      console.error("Error generating alerts:", error);
      toast.error("Failed to generate sample alerts");
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Total Alerts</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={stats.critical > 0 ? 'border-red-500' : ''}>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold text-red-600">{stats.critical}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.warning}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <BellOff className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Unacknowledged</p>
                <p className="text-2xl font-bold text-orange-600">{stats.unacknowledged}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>Monitoring Alerts</CardTitle>
                <CardDescription>Device, validation, and drift alerts</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Alerts</SelectItem>
                  <SelectItem value="unresolved">Unresolved</SelectItem>
                  <SelectItem value="critical">Critical Only</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={loadAlerts} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
              <p className="text-lg font-medium">No Active Alerts</p>
              <p className="text-muted-foreground mb-4">All systems operating normally</p>
              <Button variant="outline" onClick={generateSampleAlerts}>
                Generate Sample Alerts
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div 
                  key={alert.id} 
                  className={`p-4 rounded-lg border ${
                    alert.resolved_at ? 'bg-muted/30' : 
                    alert.severity === 'critical' ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800' :
                    alert.severity === 'warning' ? 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800' :
                    'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
                    <div className="flex items-start gap-3">
                      {getSeverityIcon(alert.severity)}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {getSeverityBadge(alert.severity)}
                          <Badge variant="outline" className="text-xs">
                            {getAlertTypeIcon(alert.alert_type)}
                            <span className="ml-1">{alert.alert_type.replace('_', ' ')}</span>
                          </Badge>
                        </div>
                        <p className={`font-medium ${alert.resolved_at ? 'text-muted-foreground line-through' : ''}`}>
                          {alert.message}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {new Date(alert.created_at).toLocaleString()}
                          {alert.acknowledged_at && (
                            <span className="ml-2">• Acknowledged {new Date(alert.acknowledged_at).toLocaleString()}</span>
                          )}
                          {alert.resolved_at && (
                            <span className="ml-2 text-green-600">• Resolved {new Date(alert.resolved_at).toLocaleString()}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {!alert.resolved_at && (
                      <div className="flex flex-col sm:flex-row gap-2 mt-3 sm:mt-0">
                        {!alert.acknowledged_at && (
                          <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => acknowledgeAlert(alert.id)}>
                            Acknowledge
                          </Button>
                        )}
                        <Button size="sm" className="w-full sm:w-auto" onClick={() => resolveAlert(alert.id)}>
                          Resolve
                        </Button>
                      </div>
                    )}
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

export default AlertsMonitoring;
