import { Wifi, CheckCircle2, AlertCircle, XCircle, Clock, Activity, TrendingUp, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface IntegrationHubPanelProps {
  patientId: string;
}

interface AIService {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  latencyP95: number;
  errorRate: number;
  lastDeploy: string;
  twinUpdates: number;
  priority: 'high' | 'medium' | 'low';
}

interface DataQualityMetric {
  source: string;
  missingRate: number;
  freshnessLag: string;
  outOfRangeRate: number;
}

export function IntegrationHubPanel({ patientId }: IntegrationHubPanelProps) {
  const aiServices: AIService[] = [
    { name: 'VitalFusion AI', status: 'healthy', latencyP95: 98, errorRate: 0.05, lastDeploy: '2024-12-10', twinUpdates: 3420, priority: 'high' },
    { name: 'AI ECG', status: 'healthy', latencyP95: 210, errorRate: 0.2, lastDeploy: '2024-12-05', twinUpdates: 890, priority: 'high' },
    { name: 'Senior Care Hub', status: 'healthy', latencyP95: 120, errorRate: 0.1, lastDeploy: '2024-12-09', twinUpdates: 2100, priority: 'high' },
    { name: 'AI Disease Progression', status: 'healthy', latencyP95: 320, errorRate: 0.15, lastDeploy: '2024-12-01', twinUpdates: 450, priority: 'high' },
    { name: 'AI Dermatology', status: 'degraded', latencyP95: 580, errorRate: 1.2, lastDeploy: '2024-11-28', twinUpdates: 120, priority: 'medium' },
    { name: 'AI Neuro Psychiatry', status: 'healthy', latencyP95: 280, errorRate: 0.3, lastDeploy: '2024-12-03', twinUpdates: 340, priority: 'medium' },
    { name: 'AI Genomics', status: 'healthy', latencyP95: 450, errorRate: 0.2, lastDeploy: '2024-11-20', twinUpdates: 85, priority: 'low' },
    { name: 'AI Cancer Intelligence', status: 'healthy', latencyP95: 390, errorRate: 0.25, lastDeploy: '2024-12-02', twinUpdates: 210, priority: 'medium' },
    { name: 'AI Wound Management', status: 'healthy', latencyP95: 260, errorRate: 0.2, lastDeploy: '2024-12-04', twinUpdates: 180, priority: 'medium' },
    { name: 'AI Respiratory Dynamics', status: 'healthy', latencyP95: 175, errorRate: 0.1, lastDeploy: '2024-12-07', twinUpdates: 560, priority: 'high' },
    { name: 'AI Well Being Score', status: 'healthy', latencyP95: 110, errorRate: 0.08, lastDeploy: '2024-12-09', twinUpdates: 1800, priority: 'high' }
  ];

  const dataQuality: DataQualityMetric[] = [
    { source: 'VitalFusion AI', missingRate: 2.1, freshnessLag: '< 1 min', outOfRangeRate: 0.5 },
    { source: 'Wearable Devices', missingRate: 5.2, freshnessLag: '< 5 min', outOfRangeRate: 1.2 },
    { source: 'Clinical Records', missingRate: 0.8, freshnessLag: '< 1 hour', outOfRangeRate: 0.1 },
    { source: 'EHR/FHIR', missingRate: 3.5, freshnessLag: '< 24 hours', outOfRangeRate: 0.3 }
  ];

  const getStatusIcon = (status: AIService['status']) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'degraded':
        return <AlertCircle className="h-4 w-4 text-amber-500" />;
      default:
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusBadge = (status: AIService['status']) => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs">🟢 Healthy</Badge>;
      case 'degraded':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 text-xs">🟡 Degraded</Badge>;
      default:
        return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-xs">🔴 Down</Badge>;
    }
  };

  const getLatencyColor = (latency: number) => {
    if (latency <= 200) return 'text-emerald-600 dark:text-emerald-400';
    if (latency <= 500) return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const healthyCount = aiServices.filter(s => s.status === 'healthy').length;
  const degradedCount = aiServices.filter(s => s.status === 'degraded').length;
  const downCount = aiServices.filter(s => s.status === 'down').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Integration Hub — AI Services Health"
        description="The Integration Hub shows the health of all connected AI Services and data sources feeding into TwinSphere™. Monitor latency, error rates, and data quality in real-time."
        details="Latency (p95) is the 95th percentile response time - green (≤200ms), yellow (≤500ms), red (>500ms). Error rate shows the percentage of failed requests. Twin Updates indicate how many times each service contributed to twin state updates in the last 24 hours. Priority indicates integration importance for core twin functionality."
        icon={<Wifi className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-3 sm:p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span className="text-xs sm:text-sm text-muted-foreground">Healthy</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">{healthyCount}</div>
        </Card>
        <Card className="p-3 sm:p-4 bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            <span className="text-xs sm:text-sm text-muted-foreground">Degraded</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400">{degradedCount}</div>
        </Card>
        <Card className="p-3 sm:p-4 bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2 mb-1">
            <XCircle className="h-4 w-4 text-red-500" />
            <span className="text-xs sm:text-sm text-muted-foreground">Down</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">{downCount}</div>
        </Card>
      </div>

      {/* Service Health Grid */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Service Health Grid
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 pl-4 sm:pl-0 text-xs sm:text-sm font-medium text-muted-foreground">Service</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Status</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Latency (p95)</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Error Rate</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Twin Updates</th>
                  <th className="pb-2 pr-4 sm:pr-0 text-xs sm:text-sm font-medium text-muted-foreground">Last Deploy</th>
                </tr>
              </thead>
              <tbody>
                {aiServices.map((service) => (
                  <tr key={service.name} className="border-b last:border-0">
                    <td className="py-2.5 pl-4 sm:pl-0">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(service.status)}
                        <span className="font-medium text-sm">{service.name}</span>
                        {service.priority === 'high' && (
                          <Badge variant="outline" className="text-xs">High</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5">{getStatusBadge(service.status)}</td>
                    <td className={`py-2.5 text-sm font-medium ${getLatencyColor(service.latencyP95)}`}>
                      {service.latencyP95}ms
                    </td>
                    <td className="py-2.5 text-sm">
                      <span className={service.errorRate > 1 ? 'text-red-600 dark:text-red-400' : ''}>
                        {service.errorRate}%
                      </span>
                    </td>
                    <td className="py-2.5 text-sm">{service.twinUpdates.toLocaleString()}</td>
                    <td className="py-2.5 pr-4 sm:pr-0 text-sm text-muted-foreground">{service.lastDeploy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Data Quality Metrics */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Database className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Data Quality Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {dataQuality.map((metric) => (
              <div
                key={metric.source}
                className="p-3 rounded-lg bg-muted/50 border"
              >
                <div className="font-medium text-sm mb-2">{metric.source}</div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Missing Rate</span>
                    <span className={metric.missingRate > 5 ? 'text-amber-600 dark:text-amber-400' : ''}>{metric.missingRate}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Freshness Lag</span>
                    <span>{metric.freshnessLag}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Out of Range</span>
                    <span className={metric.outOfRangeRate > 1 ? 'text-amber-600 dark:text-amber-400' : ''}>{metric.outOfRangeRate}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
