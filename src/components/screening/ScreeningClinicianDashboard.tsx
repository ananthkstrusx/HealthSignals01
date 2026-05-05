/**
 * Screening Clinician Dashboard
 * 
 * Real-time triage view: prioritized alerts, patient details, DACL context,
 * anomaly explainability, and action recommendations.
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AlertTriangle, Activity, ShieldCheck, Eye, X, RefreshCw, TrendingUp, Globe } from 'lucide-react';
import { useScreeningDashboard, type ScreeningAlert, type ScreeningResultRow } from '@/hooks/screening/useScreeningDashboard';
import { format } from 'date-fns';

const priorityColors: Record<string, string> = {
  critical: 'bg-destructive text-destructive-foreground',
  high: 'bg-orange-600 text-white',
  elevated: 'bg-yellow-500 text-black',
  normal: 'bg-muted text-muted-foreground',
};

const priorityIcons: Record<string, typeof AlertTriangle> = {
  critical: AlertTriangle,
  high: AlertTriangle,
  elevated: Activity,
  normal: ShieldCheck,
};

export default function ScreeningClinicianDashboard() {
  const { alerts, results, stats, loading, dismissAlert, markViewed, refetch } = useScreeningDashboard();
  const [selectedAlert, setSelectedAlert] = useState<ScreeningAlert | null>(null);
  const [selectedResult, setSelectedResult] = useState<ScreeningResultRow | null>(null);

  const handleSelectAlert = (alert: ScreeningAlert) => {
    setSelectedAlert(alert);
    setSelectedResult(results.find(r => r.userId === alert.userId) ?? null);
    if (alert.status === 'active') markViewed(alert.id);
  };

  return (
    <div className="flex flex-col h-full gap-4 p-4">
      {/* Top Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatCard label="Screened Today" value={stats.totalScreenedToday} icon={<Activity className="h-4 w-4" />} />
        <StatCard label="Critical" value={stats.criticalAlerts} variant="destructive" icon={<AlertTriangle className="h-4 w-4" />} />
        <StatCard label="High" value={stats.highAlerts} variant="warning" icon={<AlertTriangle className="h-4 w-4" />} />
        <StatCard label="Medium" value={stats.mediumAlerts} variant="default" icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Avg Confidence" value={`${(stats.avgConfidence * 100).toFixed(0)}%`} icon={<ShieldCheck className="h-4 w-4" />} />
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Alert List (Left Panel) */}
        <Card className="w-full md:w-[380px] flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => refetch()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-full">
              {alerts.length === 0 && (
                <p className="text-sm text-muted-foreground p-4">No active alerts</p>
              )}
              {alerts.map(alert => {
                const Icon = priorityIcons[alert.priority] ?? ShieldCheck;
                return (
                  <div
                    key={alert.id}
                    onClick={() => handleSelectAlert(alert)}
                    className={`flex items-start gap-3 p-3 cursor-pointer border-b hover:bg-accent/50 transition-colors ${
                      selectedAlert?.id === alert.id ? 'bg-accent' : ''
                    } ${alert.status === 'active' ? 'font-medium' : 'opacity-75'}`}
                  >
                    <Badge className={`${priorityColors[alert.priority]} shrink-0 mt-0.5`}>
                      <Icon className="h-3 w-3 mr-1" />
                      {alert.priority}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate">{alert.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {alert.createdAt ? format(new Date(alert.createdAt), 'HH:mm · MMM d') : ''}
                        {alert.anomalyFlag && ' · 🚨 Anomaly'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={(e) => { e.stopPropagation(); dismissAlert(alert.id); }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                );
              })}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Detail Panel (Main) */}
        <Card className="flex-1 hidden md:flex flex-col">
          <CardContent className="flex-1 p-4">
            {!selectedAlert ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>Select an alert to view details</p>
              </div>
            ) : (
              <ScrollArea className="h-full">
                <div className="space-y-4">
                  {/* Patient ID */}
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground">Patient</h3>
                    <p className="text-xs font-mono">{selectedAlert.userId}</p>
                  </div>

                  <Separator />

                  {/* Risk Summary */}
                  <div>
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Activity className="h-4 w-4" /> Risk Summary
                    </h3>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="rounded-lg border p-2">
                        <p className="text-[10px] text-muted-foreground">Population Risk</p>
                        <Badge variant="outline">{selectedAlert.populationRisk ?? 'N/A'}</Badge>
                      </div>
                      <div className="rounded-lg border p-2">
                        <p className="text-[10px] text-muted-foreground">Final Priority</p>
                        <Badge className={priorityColors[selectedResult?.finalPriority ?? 'normal']}>
                          {selectedResult?.finalPriority ?? selectedAlert.priority}
                        </Badge>
                      </div>
                      {selectedResult && (
                        <div className="rounded-lg border p-2">
                          <p className="text-[10px] text-muted-foreground">Confidence</p>
                          <p className="text-sm font-medium">{(selectedResult.confidence * 100).toFixed(0)}%</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Anomaly Section */}
                  {selectedAlert.anomalyFlag && selectedResult?.anomalyDetails && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="text-sm font-semibold flex items-center gap-2 text-destructive">
                          <AlertTriangle className="h-4 w-4" /> Anomaly Detected
                        </h3>
                        <div className="mt-2 space-y-1 text-xs">
                          <p><span className="text-muted-foreground">Type:</span> {selectedResult.anomalyDetails.type}</p>
                          <p><span className="text-muted-foreground">System:</span> {selectedResult.anomalyDetails.system}</p>
                          <p><span className="text-muted-foreground">Severity:</span> {selectedResult.anomalyDetails.severity}</p>
                          {selectedResult.anomalyDetails.patterns?.length > 0 && (
                            <p><span className="text-muted-foreground">Patterns:</span> {selectedResult.anomalyDetails.patterns.join(', ')}</p>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* DACL Context */}
                  {Object.keys(selectedAlert.daclContext).length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <Globe className="h-4 w-4" /> Context Intelligence (DACL)
                        </h3>
                        <div className="mt-2 space-y-1 text-xs">
                          <p><span className="text-muted-foreground">Base Risk:</span> {selectedAlert.daclContext.baseRisk}</p>
                          <p><span className="text-muted-foreground">Adjusted Risk:</span> {selectedAlert.daclContext.adjustedRisk}</p>
                          <p><span className="text-muted-foreground">BMI Context:</span> {selectedAlert.daclContext.bmiContext}</p>
                          {selectedAlert.daclContext.priorsApplied?.length > 0 && (
                            <p><span className="text-muted-foreground">Priors:</span> {selectedAlert.daclContext.priorsApplied.join(', ')}</p>
                          )}
                          {selectedAlert.daclContext.amplificationCapped && (
                            <Badge variant="outline" className="text-[10px]">Amplification capped</Badge>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Reason & Action */}
                  {selectedResult && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <Eye className="h-4 w-4" /> Explainability
                        </h3>
                        <div className="mt-2 space-y-1 text-xs">
                          <p><span className="text-muted-foreground">Reason:</span> {selectedResult.finalReason}</p>
                          <p><span className="text-muted-foreground">Action:</span> {selectedResult.actionRecommendation}</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Stat Card ───

function StatCard({ label, value, variant, icon }: {
  label: string;
  value: number | string;
  variant?: 'destructive' | 'warning' | 'default';
  icon?: React.ReactNode;
}) {
  const bg = variant === 'destructive'
    ? 'border-destructive/30 bg-destructive/5'
    : variant === 'warning'
      ? 'border-orange-500/30 bg-orange-500/5'
      : 'border-border';

  return (
    <Card className={`${bg}`}>
      <CardContent className="p-3 flex items-center gap-2">
        {icon}
        <div>
          <p className="text-[10px] text-muted-foreground">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
