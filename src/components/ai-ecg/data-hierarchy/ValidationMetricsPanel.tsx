import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart3, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ECGDataHierarchyService } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const ValidationMetricsPanel: React.FC = () => {
  const [metrics, setMetrics] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      const data = await ECGDataHierarchyService.getValidationMetrics();
      setMetrics(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load validation metrics",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Validation Metrics (Real Data Only)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-blue-50 p-3 rounded-lg mb-4 text-sm">
          <strong>Note:</strong> All metrics use 100% real clinical ECG data for validation.
          Synthetic data is excluded from performance reporting.
        </div>

        <div className="space-y-4">
          {metrics.map((metric) => (
            <div key={metric.id} className="p-4 border rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {new Date(metric.validation_date).toLocaleDateString()}
                </span>
                {metric.metric_drift_acceptable ? (
                  <Badge className="bg-green-500">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Drift OK
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    Drift Alert
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Accuracy</span>
                    <span>{metric.accuracy?.toFixed(1)}%</span>
                  </div>
                  <Progress value={metric.accuracy || 0} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Precision</span>
                    <span>{metric.precision_score?.toFixed(1)}%</span>
                  </div>
                  <Progress value={metric.precision_score || 0} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Recall</span>
                    <span>{metric.recall?.toFixed(1)}%</span>
                  </div>
                  <Progress value={metric.recall || 0} />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>F1 Score</span>
                    <span>{metric.f1_score?.toFixed(1)}%</span>
                  </div>
                  <Progress value={metric.f1_score || 0} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                <div>AUC-ROC: {metric.auc_roc?.toFixed(3)}</div>
                <div>ΔAUC: {metric.delta_auc_real?.toFixed(3)}</div>
                <div>Samples: {metric.validation_sample_count.toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>

        {metrics.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No validation metrics recorded</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
