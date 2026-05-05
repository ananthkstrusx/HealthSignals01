import { Activity, Target, Clock, Shield, TrendingUp, Zap, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface AIWellBeingOverviewProps {
  patientId: string;
}

export function AIWellBeingOverview({ patientId }: AIWellBeingOverviewProps) {
  // Success metrics - would come from actual service monitoring
  const metrics = {
    predictionAccuracy: 87,
    latency: 145,
    uptime: 99.92,
    explainabilityScore: 94
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return "text-emerald-600 dark:text-emerald-400";
    if (value >= thresholds.warning) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const getStatusBadge = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Healthy</Badge>;
    if (value >= thresholds.warning) return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Monitor</Badge>;
    return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">Attention</Badge>;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="AI Well Being — Executive Summary"
        description="Forecura TwinSphere™ AI Well Being provides a continuously-updated virtual representation of your health that fuses physiological, behavioral, contextual, and historical data to simulate, predict, and recommend personalized health actions."
        details="This module delivers real-time and near-real-time simulation & forecasting (1 minute to 24 hours configurable), supports personalized intervention suggestions with confidence scores and provenance, and maintains prediction accuracy targets with full explainability for every recommendation."
        icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Goals Card */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Target className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Goals & Success Criteria
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-medium text-sm mb-2">Primary Goals</h4>
              <ul className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                  Reusable, modular TwinSphere service
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                  Real-time simulation & forecasting
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                  Personalized interventions with confidence
                </li>
              </ul>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <h4 className="font-medium text-sm mb-2">Success Metrics</h4>
              <ul className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <TrendingUp className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                  Prediction accuracy: MAE/RMSE thresholds
                </li>
                <li className="flex items-start gap-2">
                  <Zap className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                  Latency: &lt;200ms inference
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                  Uptime: 99.9% SLA
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real-time KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm text-muted-foreground">Prediction Accuracy</span>
            {getStatusBadge(metrics.predictionAccuracy, { good: 85, warning: 70 })}
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${getStatusColor(metrics.predictionAccuracy, { good: 85, warning: 70 })}`}>
            {metrics.predictionAccuracy}%
          </div>
          <Progress value={metrics.predictionAccuracy} className="h-1.5 mt-2" />
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm text-muted-foreground">Latency (p95)</span>
            {metrics.latency <= 200 ? (
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Target Met</Badge>
            ) : (
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Above Target</Badge>
            )}
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${metrics.latency <= 200 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {metrics.latency}ms
          </div>
          <div className="text-xs text-muted-foreground mt-1">Target: &lt;200ms</div>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm text-muted-foreground">Uptime</span>
            {getStatusBadge(metrics.uptime, { good: 99.9, warning: 99 })}
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${getStatusColor(metrics.uptime, { good: 99.9, warning: 99 })}`}>
            {metrics.uptime}%
          </div>
          <div className="text-xs text-muted-foreground mt-1">SLA: 99.9%</div>
        </Card>

        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm text-muted-foreground">Explainability</span>
            {getStatusBadge(metrics.explainabilityScore, { good: 90, warning: 75 })}
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${getStatusColor(metrics.explainabilityScore, { good: 90, warning: 75 })}`}>
            {metrics.explainabilityScore}%
          </div>
          <Progress value={metrics.explainabilityScore} className="h-1.5 mt-2" />
        </Card>
      </div>

      {/* Quick Links */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <button className="p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-center">
              <TrendingUp className="h-5 w-5 mx-auto mb-1 text-primary" />
              <span className="text-xs sm:text-sm font-medium">View Forecasts</span>
            </button>
            <button className="p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-center">
              <Target className="h-5 w-5 mx-auto mb-1 text-primary" />
              <span className="text-xs sm:text-sm font-medium">Interventions</span>
            </button>
            <button className="p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-center">
              <Shield className="h-5 w-5 mx-auto mb-1 text-primary" />
              <span className="text-xs sm:text-sm font-medium">Safety Status</span>
            </button>
            <button className="p-3 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors text-center">
              <Activity className="h-5 w-5 mx-auto mb-1 text-primary" />
              <span className="text-xs sm:text-sm font-medium">AI Reports</span>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
