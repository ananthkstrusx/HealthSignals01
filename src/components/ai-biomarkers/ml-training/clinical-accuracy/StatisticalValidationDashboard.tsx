import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ValidationMetric {
  name: string;
  value: number;
  target: string;
  status: 'pass' | 'warning' | 'fail';
  trend: 'up' | 'down' | 'stable';
  syntheticImpact: number;
}

const metrics: ValidationMetric[] = [
  { name: 'Mean Absolute Error (MAE)', value: 0.18, target: '≤0.25', status: 'pass', trend: 'down', syntheticImpact: -15 },
  { name: 'Root Mean Square Error (RMSE)', value: 0.24, target: '≤0.30', status: 'pass', trend: 'down', syntheticImpact: -12 },
  { name: 'Coefficient of Variation (CV)', value: 3.2, target: '≤4%', status: 'pass', trend: 'stable', syntheticImpact: 0 },
  { name: 'R² Score', value: 0.95, target: '≥0.94', status: 'pass', trend: 'up', syntheticImpact: 8 },
  { name: 'AUC-ROC', value: 0.94, target: '≥0.93', status: 'pass', trend: 'up', syntheticImpact: 5 },
  { name: 'Sensitivity', value: 91, target: '≥90%', status: 'pass', trend: 'up', syntheticImpact: 12 },
  { name: 'Specificity', value: 92, target: '≥90%', status: 'pass', trend: 'up', syntheticImpact: 10 },
  { name: 'Bland-Altman LoA', value: 0.42, target: '≤0.50', status: 'pass', trend: 'down', syntheticImpact: -8 }
];

export const StatisticalValidationDashboard: React.FC = () => {
  const getStatusBadge = (status: ValidationMetric['status']) => {
    switch (status) {
      case 'pass':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Pass</Badge>;
      case 'warning':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200">Warning</Badge>;
      case 'fail':
        return <Badge variant="destructive">Fail</Badge>;
    }
  };

  const getTrendIcon = (trend: ValidationMetric['trend']) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      case 'stable':
        return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Statistical Validation Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics.map((metric) => (
              <div key={metric.name} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">{metric.name}</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Target: {metric.target}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-2xl font-bold">{metric.value}{metric.name.includes('%') ? '%' : ''}</div>
                    <div className="text-xs text-muted-foreground">
                      Synthetic impact: {metric.syntheticImpact > 0 ? '+' : ''}{metric.syntheticImpact}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(metric.trend)}
                    {getStatusBadge(metric.status)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Calibration Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Overall Performance Status</span>
              <Badge className="bg-green-100 text-green-800 border-green-200">Clinically Stable</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Calibration Drift Check</span>
              <span className="font-medium">2 hours ago</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Synthetic Data Contribution</span>
              <span className="font-medium">16.2% of training set</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subgroup Fairness Status</span>
              <Badge className="bg-green-100 text-green-800 border-green-200">Pass (p {'>'} 0.05)</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
