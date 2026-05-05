import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

interface PerformanceMetric {
  condition: string;
  sensitivity: number;
  sensitivityCI: [number, number];
  specificity: number;
  specificityCI: [number, number];
  ppv: number;
  npv: number;
  rocAUC: number;
  threshold: number;
  testSet: string;
  prevalence: number;
}

interface PerformanceMetricsCardProps {
  metric: PerformanceMetric;
  useCase?: 'triage' | 'confirmatory' | 'screening';
}

export const PerformanceMetricsCard: React.FC<PerformanceMetricsCardProps> = ({ metric, useCase = 'triage' }) => {
  const getSeverityColor = (value: number, type: 'sens' | 'spec') => {
    const threshold = type === 'sens' ? 0.95 : 0.90;
    if (value >= threshold) return 'text-green-600';
    if (value >= threshold - 0.05) return 'text-yellow-600';
    return 'text-red-600';
  };

  const formatCI = (ci: [number, number]) => `(CI: ${(ci[0] * 100).toFixed(1)}–${(ci[1] * 100).toFixed(1)}%)`;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{metric.condition}</CardTitle>
          <Badge variant={useCase === 'triage' ? 'default' : 'secondary'}>
            {useCase === 'triage' ? 'Urgent Triage' : useCase === 'confirmatory' ? 'Confirmatory' : 'Screening'}
          </Badge>
        </div>
        <CardDescription>Test Set: {metric.testSet} • Prevalence: {(metric.prevalence * 100).toFixed(1)}%</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Sensitivity */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-muted-foreground mb-1">Sensitivity</div>
            <div className={`text-2xl font-bold ${getSeverityColor(metric.sensitivity, 'sens')}`}>
              {(metric.sensitivity * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">{formatCI(metric.sensitivityCI)}</div>
          </div>

          {/* Specificity */}
          <div>
            <div className="text-sm text-muted-foreground mb-1">Specificity</div>
            <div className={`text-2xl font-bold ${getSeverityColor(metric.specificity, 'spec')}`}>
              {(metric.specificity * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground">{formatCI(metric.specificityCI)}</div>
          </div>
        </div>

        {/* PPV/NPV */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
          <div>
            <div className="text-sm text-muted-foreground mb-1">PPV</div>
            <div className="text-lg font-semibold">{(metric.ppv * 100).toFixed(1)}%</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">NPV</div>
            <div className="text-lg font-semibold">{(metric.npv * 100).toFixed(1)}%</div>
          </div>
        </div>

        {/* AUC & Threshold */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
          <div>
            <div className="text-sm text-muted-foreground mb-1">ROC AUC</div>
            <div className="text-lg font-semibold">{metric.rocAUC.toFixed(3)}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Threshold</div>
            <div className="text-lg font-semibold">{metric.threshold.toFixed(2)}</div>
          </div>
        </div>

        {/* Alert if metrics are below target */}
        {(metric.sensitivity < 0.90 || metric.specificity < 0.85) && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
            <div className="text-sm text-amber-800">
              Performance below target thresholds. Review threshold calibration or model updates.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Clinician Card - simplified summary for quick reference
export const ClinicianCard: React.FC<{ metric: PerformanceMetric }> = ({ metric }) => {
  return (
    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="font-semibold text-blue-900 mb-2">{metric.condition}</div>
      <div className="text-sm text-blue-800">
        <strong>Sensitivity:</strong> {(metric.sensitivity * 100).toFixed(1)}% 
        {' '}(CI {(metric.sensitivityCI[0] * 100).toFixed(1)}–{(metric.sensitivityCI[1] * 100).toFixed(1)}%)
      </div>
      <div className="text-sm text-blue-800">
        <strong>Specificity:</strong> {(metric.specificity * 100).toFixed(1)}% 
        {' '}(CI {(metric.specificityCI[0] * 100).toFixed(1)}–{(metric.specificityCI[1] * 100).toFixed(1)}%)
      </div>
      <div className="text-sm text-blue-800 mt-1">
        <strong>Threshold:</strong> {metric.threshold.toFixed(2)} • Use for urgent triage
      </div>
    </div>
  );
};