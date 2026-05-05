import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface DriftMonitorProps {
  patientId: string;
}

interface ModelStatus {
  name: string;
  status: 'healthy' | 'drift_detected' | 'flagged_for_review';
  driftScore: number;
  lastChecked: string;
}

const models: ModelStatus[] = [
  { name: 'Forecura Vytalynx BP Model', status: 'healthy', driftScore: 0.02, lastChecked: '2h ago' },
  { name: 'Glucose Predictor', status: 'drift_detected', driftScore: 0.15, lastChecked: '1h ago' },
  { name: 'ECG Classifier', status: 'healthy', driftScore: 0.04, lastChecked: '30m ago' },
  { name: 'SpO2 Estimator', status: 'healthy', driftScore: 0.01, lastChecked: '45m ago' },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'drift_detected':
      return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600">Drift Detected</Badge>;
    case 'flagged_for_review':
      return <Badge variant="outline" className="bg-red-500/10 text-red-600">Flagged for Review</Badge>;
    default:
      return <Badge variant="outline" className="bg-green-500/10 text-green-600">Healthy</Badge>;
  }
};

export function DriftMonitor({ patientId }: DriftMonitorProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-orange-500/10">
              <Activity className="h-4 w-4 text-orange-500" />
            </div>
            Model Drift Monitor
          </div>
          <Button variant="ghost" size="sm">
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {models.map((model, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-3">
                {model.status === 'healthy' ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                )}
                <div>
                  <div className="text-sm font-medium">{model.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Drift: {(model.driftScore * 100).toFixed(1)}% • {model.lastChecked}
                  </div>
                </div>
              </div>
              {getStatusBadge(model.status)}
            </div>
          ))}
        </div>
        
        <div className="mt-4 p-3 rounded-lg border">
          <div className="text-xs text-muted-foreground">
            <strong>Drift threshold:</strong> 10% deviation triggers alert. 
            Models are checked every 30 minutes using KL-divergence.
          </div>
        </div>
        
        <p className="text-[10px] text-muted-foreground text-center mt-3 italic">
          Drift detection is observational only — no real-time model updates occur
        </p>
      </CardContent>
    </Card>
  );
}
