
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart, LineChart, Settings, TrendingUp, Target } from 'lucide-react';

export function EvaluationTab() {
  const [evaluationResults] = useState({
    accuracy: 94.2,
    precision: 91.8,
    recall: 93.5,
    f1Score: 92.6,
    auc: 0.967
  });

  const [confusionMatrix] = useState([
    [850, 12, 8, 5],
    [15, 920, 18, 7],
    [10, 22, 895, 13],
    [8, 5, 15, 945]
  ]);

  return (
    <div className="space-y-6">
      {/* Performance Metrics Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Model Performance Metrics
          </CardTitle>
          <CardDescription>
            Comprehensive evaluation results on MIT-BIH test dataset
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{evaluationResults.accuracy}%</div>
              <div className="text-sm text-muted-foreground">Accuracy</div>
              <Progress value={evaluationResults.accuracy} className="mt-2" />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{evaluationResults.precision}%</div>
              <div className="text-sm text-muted-foreground">Precision</div>
              <Progress value={evaluationResults.precision} className="mt-2" />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{evaluationResults.recall}%</div>
              <div className="text-sm text-muted-foreground">Recall</div>
              <Progress value={evaluationResults.recall} className="mt-2" />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{evaluationResults.f1Score}%</div>
              <div className="text-sm text-muted-foreground">F1-Score</div>
              <Progress value={evaluationResults.f1Score} className="mt-2" />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{evaluationResults.auc}</div>
              <div className="text-sm text-muted-foreground">AUC</div>
              <Progress value={evaluationResults.auc * 100} className="mt-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Confusion Matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5" />
              Confusion Matrix
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground mb-4">
                Classes: Normal, Atrial Fib, Ventricular, Other
              </div>
              {confusionMatrix.map((row, i) => (
                <div key={i} className="flex gap-2">
                  {row.map((value, j) => (
                    <div
                      key={j}
                      className={`flex-1 text-center p-2 text-sm font-medium rounded ${
                        i === j
                          ? 'bg-green-100 text-green-800'
                          : value > 20
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {value}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Performance by Class */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Class-wise Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {['Normal Rhythm', 'Atrial Fibrillation', 'Ventricular Arrhythmia', 'Other Abnormal'].map((className, index) => (
                <div key={className} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{className}</span>
                    <Badge variant="outline">{95 - index * 2}% Accuracy</Badge>
                  </div>
                  <Progress value={95 - index * 2} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Model Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChart className="h-5 w-5" />
            Model Architecture Comparison
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { name: 'CNN-LSTM v2.1', accuracy: 94.2, params: '2.3M', inference: '12ms' },
              { name: 'Transformer v1.8', accuracy: 96.1, params: '4.7M', inference: '18ms' },
              { name: 'TSMixer v3.0', accuracy: 92.8, params: '1.1M', inference: '8ms' },
              { name: 'Bayesian-CNN v1.5', accuracy: 93.5, params: '2.8M', inference: '15ms' }
            ].map((model) => (
              <div key={model.name} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <h4 className="font-medium">{model.name}</h4>
                  <div className="text-sm text-muted-foreground">
                    {model.params} parameters • {model.inference} inference time
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{model.accuracy}%</div>
                  <div className="text-xs text-muted-foreground">Accuracy</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Evaluation Actions */}
      <div className="flex gap-4">
        <Button variant="outline" className="flex-1">
          <Settings className="mr-2 h-4 w-4" />
          Configure Test Parameters
        </Button>
        <Button className="flex-1">
          <BarChart className="mr-2 h-4 w-4" />
          Run Comprehensive Evaluation
        </Button>
      </div>
    </div>
  );
}
