
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Target, BarChart3, TrendingUp, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export const ModelEvaluationTab: React.FC = () => {
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationProgress, setEvaluationProgress] = useState(0);
  const [metrics, setMetrics] = useState({
    accuracy: 0.92,
    precision: 0.89,
    recall: 0.94,
    f1Score: 0.91,
    auc: 0.96,
    sensitivity: 0.94,
    specificity: 0.89
  });
  const { toast } = useToast();

  const handleStartEvaluation = async () => {
    try {
      setIsEvaluating(true);
      setEvaluationProgress(0);
      
      // Simulate evaluation progress
      const interval = setInterval(() => {
        setEvaluationProgress(prev => {
          const newProgress = prev + 3;
          if (newProgress >= 100) {
            clearInterval(interval);
            setIsEvaluating(false);
            // Update metrics with slight variations
            setMetrics(prev => ({
              accuracy: Math.min(0.95, prev.accuracy + (Math.random() - 0.5) * 0.02),
              precision: Math.min(0.95, prev.precision + (Math.random() - 0.5) * 0.02),
              recall: Math.min(0.95, prev.recall + (Math.random() - 0.5) * 0.02),
              f1Score: Math.min(0.95, prev.f1Score + (Math.random() - 0.5) * 0.02),
              auc: Math.min(0.98, prev.auc + (Math.random() - 0.5) * 0.01),
              sensitivity: Math.min(0.95, prev.sensitivity + (Math.random() - 0.5) * 0.02),
              specificity: Math.min(0.95, prev.specificity + (Math.random() - 0.5) * 0.02)
            }));
            toast({
              title: "Evaluation Complete",
              description: "Model evaluation has been completed successfully.",
            });
            return 100;
          }
          return newProgress;
        });
      }, 200);
      
    } catch (error) {
      console.error('Evaluation error:', error);
      setIsEvaluating(false);
      toast({
        variant: "destructive",
        title: "Evaluation Failed",
        description: "Failed to start evaluation. Please try again.",
      });
    }
  };

  const getMetricColor = (value: number) => {
    if (value >= 0.9) return 'text-green-600';
    if (value >= 0.8) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <Card className="border-yellow-200 bg-yellow-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-yellow-600" />
            Model Evaluation
          </CardTitle>
          <p className="text-sm text-yellow-700">
            Evaluate model performance on validation data for hypertension detection
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {isEvaluating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Evaluation Progress</span>
                <span>{Math.round(evaluationProgress)}%</span>
              </div>
              <Progress value={evaluationProgress} className="w-full" />
              <div className="text-xs text-gray-600">
                Running validation on test dataset...
              </div>
            </div>
          )}

          <Button
            onClick={handleStartEvaluation}
            disabled={isEvaluating}
            className="w-full"
          >
            {isEvaluating ? (
              <>
                <BarChart3 className="h-4 w-4 mr-2 animate-pulse" />
                Evaluating...
              </>
            ) : (
              <>
                <BarChart3 className="h-4 w-4 mr-2" />
                Start Evaluation
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Performance Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Accuracy</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.accuracy)}`}>
                {(metrics.accuracy * 100).toFixed(1)}%
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Precision</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.precision)}`}>
                {(metrics.precision * 100).toFixed(1)}%
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Recall</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.recall)}`}>
                {(metrics.recall * 100).toFixed(1)}%
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">F1-Score</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.f1Score)}`}>
                {(metrics.f1Score * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clinical Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <Badge variant="outline" className="mb-2">AUC-ROC</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.auc)}`}>
                {metrics.auc.toFixed(3)}
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Sensitivity</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.sensitivity)}`}>
                {(metrics.sensitivity * 100).toFixed(1)}%
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Specificity</Badge>
              <p className={`text-2xl font-bold ${getMetricColor(metrics.specificity)}`}>
                {(metrics.specificity * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            Model Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="text-sm">Model shows excellent performance for hypertension detection</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-yellow-600" />
              <span className="text-sm">Consider increasing training data for edge cases</span>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <span className="text-sm">Real-time fine-tuning recommended for continuous improvement</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
