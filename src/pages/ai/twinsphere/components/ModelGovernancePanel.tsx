import { Settings, AlertTriangle, CheckCircle2, Clock, TrendingUp, RefreshCw, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface ModelGovernancePanelProps {
  patientId: string;
}

interface ModelVersion {
  name: string;
  version: string;
  lastTrained: string;
  status: 'active' | 'canary' | 'deprecated';
  metrics: {
    mae: number;
    rmse: number;
    calibration: number;
  };
  drift: 'none' | 'minor' | 'significant';
}

export function ModelGovernancePanel({ patientId }: ModelGovernancePanelProps) {
  const models: ModelVersion[] = [
    {
      name: 'TFT Forecaster (Primary)',
      version: 'v1.0.0',
      lastTrained: '2024-12-01',
      status: 'active',
      metrics: { mae: 2.3, rmse: 3.1, calibration: 0.92 },
      drift: 'none'
    },
    {
      name: 'TFT Forecaster (Ensemble 2)',
      version: 'v1.0.0',
      lastTrained: '2024-12-01',
      status: 'active',
      metrics: { mae: 2.5, rmse: 3.3, calibration: 0.89 },
      drift: 'none'
    },
    {
      name: 'TFT Forecaster (Ensemble 3)',
      version: 'v1.0.0',
      lastTrained: '2024-12-01',
      status: 'active',
      metrics: { mae: 2.4, rmse: 3.2, calibration: 0.91 },
      drift: 'minor'
    },
    {
      name: 'LightGBM Adjudicator',
      version: 'v1.2.0',
      lastTrained: '2024-12-05',
      status: 'active',
      metrics: { mae: 1.8, rmse: 2.4, calibration: 0.95 },
      drift: 'none'
    },
    {
      name: 'Causal Engine (CausalNex)',
      version: 'v0.9.0',
      lastTrained: '2024-11-28',
      status: 'active',
      metrics: { mae: 0, rmse: 0, calibration: 0.88 },
      drift: 'none'
    },
    {
      name: 'TFT Forecaster (Canary)',
      version: 'v1.1.0-beta',
      lastTrained: '2024-12-08',
      status: 'canary',
      metrics: { mae: 2.1, rmse: 2.9, calibration: 0.93 },
      drift: 'none'
    }
  ];

  const offlineValidationSchedule = [
    { model: 'TFT Ensemble', nextValidation: '2024-12-15', frequency: 'Bi-weekly' },
    { model: 'LightGBM Adjudicator', nextValidation: '2024-12-19', frequency: 'Weekly' },
    { model: 'Causal Engine', nextValidation: '2024-12-28', frequency: 'Monthly' }
  ];

  const getStatusBadge = (status: ModelVersion['status']) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Active</Badge>;
      case 'canary':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Canary</Badge>;
      default:
        return <Badge variant="outline">Deprecated</Badge>;
    }
  };

  const getDriftBadge = (drift: ModelVersion['drift']) => {
    switch (drift) {
      case 'none':
        return <Badge variant="outline" className="text-xs border-emerald-500 text-emerald-600 dark:text-emerald-400">No Drift</Badge>;
      case 'minor':
        return <Badge variant="outline" className="text-xs border-amber-500 text-amber-600 dark:text-amber-400">Minor Drift</Badge>;
      default:
        return <Badge variant="destructive" className="text-xs">Significant Drift</Badge>;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Model Governance — Version Control & Monitoring"
        description="Model Governance tracks all model versions, validation metrics, drift detection, and retraining schedules. This ensures AI predictions remain accurate and compliant with clinical standards."
        details="MAE (Mean Absolute Error) and RMSE (Root Mean Square Error) measure prediction accuracy - lower is better. Calibration score indicates how well predicted probabilities match actual outcomes (closer to 1.0 is better). Drift detection monitors for changes in model performance over time, triggering retraining when needed."
        icon={<Settings className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Model Zoo */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Database className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Model Zoo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 pl-4 sm:pl-0 text-xs sm:text-sm font-medium text-muted-foreground">Model</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Version</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Status</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">MAE</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">RMSE</th>
                  <th className="pb-2 text-xs sm:text-sm font-medium text-muted-foreground">Calibration</th>
                  <th className="pb-2 pr-4 sm:pr-0 text-xs sm:text-sm font-medium text-muted-foreground">Drift</th>
                </tr>
              </thead>
              <tbody>
                {models.map((model) => (
                  <tr key={model.name + model.version} className="border-b last:border-0">
                    <td className="py-3 pl-4 sm:pl-0">
                      <div className="font-medium text-sm">{model.name}</div>
                      <div className="text-xs text-muted-foreground">Last trained: {model.lastTrained}</div>
                    </td>
                    <td className="py-3 text-sm">{model.version}</td>
                    <td className="py-3">{getStatusBadge(model.status)}</td>
                    <td className="py-3 text-sm">{model.metrics.mae > 0 ? model.metrics.mae.toFixed(2) : 'N/A'}</td>
                    <td className="py-3 text-sm">{model.metrics.rmse > 0 ? model.metrics.rmse.toFixed(2) : 'N/A'}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Progress value={model.metrics.calibration * 100} className="h-1.5 w-16" />
                        <span className="text-xs">{Math.round(model.metrics.calibration * 100)}%</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 sm:pr-0">{getDriftBadge(model.drift)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Offline Validation Schedule */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Offline Validation Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {offlineValidationSchedule.map((schedule) => (
              <div
                key={schedule.model}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border"
              >
                <div>
                  <div className="font-medium text-sm">{schedule.model}</div>
                  <div className="text-xs text-muted-foreground">{schedule.frequency} offline validation</div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{schedule.nextValidation}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground text-center mt-3 italic">
            Models are validated offline only — no real-time updates or adaptive learning
          </p>
        </CardContent>
      </Card>

      {/* Drift Alerts */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Drift Detection Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {models.some(m => m.drift !== 'none') ? (
            <div className="space-y-3">
              {models.filter(m => m.drift !== 'none').map((model) => (
                <div
                  key={model.name}
                  className={`p-3 rounded-lg border ${
                    model.drift === 'significant'
                      ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800'
                      : 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className={`h-4 w-4 mt-0.5 ${
                      model.drift === 'significant' ? 'text-red-500' : 'text-amber-500'
                    }`} />
                    <div>
                      <div className="font-medium text-sm">{model.name}</div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {model.drift === 'minor'
                          ? 'Minor performance drift detected. Monitoring closely.'
                          : 'Significant drift detected. Flagged for offline review.'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              All models operating within acceptable drift thresholds.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
