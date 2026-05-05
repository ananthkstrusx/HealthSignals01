import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Play, 
  Pause, 
  RefreshCw,
  Database,
  TrendingUp,
  Activity,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

interface TrainingMetrics {
  totalSamples: number;
  validatedSamples: number;
  accuracy: number;
  sensitivity: number;
  specificity: number;
  lastTrainingDate: string;
  modelVersion: string;
}

export const MLTrainingPanel: React.FC = () => {
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  
  const [metrics] = useState<TrainingMetrics>({
    totalSamples: 12450,
    validatedSamples: 8920,
    accuracy: 94.2,
    sensitivity: 92.8,
    specificity: 95.6,
    lastTrainingDate: '2024-01-18',
    modelVersion: 'FRDE-v2.3.1'
  });

  const handleStartTraining = () => {
    setIsTraining(true);
    setTrainingProgress(0);
    
    // Simulate training progress
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsTraining(false);
          toast.success('FRDE™ model training completed successfully');
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 500);
    
    toast.info('Starting FRDE™ model training...');
  };

  const handlePauseTraining = () => {
    setIsTraining(false);
    toast.info('Training paused');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-purple-500/5 to-purple-500/10 border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                FRDE™ ML Training
              </CardTitle>
              <CardDescription>
                Train and calibrate the Forecura Respiratory Dynamics Engine using collected data
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              {metrics.modelVersion}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Training Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Training Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isTraining && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Training Progress</span>
                <span>{Math.round(trainingProgress)}%</span>
              </div>
              <Progress value={trainingProgress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Processing respiratory patterns and calibrating detection models...
              </p>
            </div>
          )}
          
          <div className="flex flex-wrap gap-2">
            {!isTraining ? (
              <Button onClick={handleStartTraining} className="gap-2">
                <Play className="h-4 w-4" />
                Start Training
              </Button>
            ) : (
              <Button onClick={handlePauseTraining} variant="outline" className="gap-2">
                <Pause className="h-4 w-4" />
                Pause Training
              </Button>
            )}
            <Button variant="outline" className="gap-2" disabled={isTraining}>
              <RefreshCw className="h-4 w-4" />
              Retrain from Scratch
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Training Data Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Database className="h-8 w-8 text-blue-500" />
              <div className="text-right">
                <p className="text-2xl font-bold">{metrics.totalSamples.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total Samples</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <CheckCircle className="h-8 w-8 text-green-500" />
              <div className="text-right">
                <p className="text-2xl font-bold">{metrics.validatedSamples.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Validated</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <TrendingUp className="h-8 w-8 text-purple-500" />
              <div className="text-right">
                <p className="text-2xl font-bold">{metrics.accuracy}%</p>
                <p className="text-xs text-muted-foreground">Accuracy</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Activity className="h-8 w-8 text-amber-500" />
              <div className="text-right">
                <p className="text-2xl font-bold">{metrics.sensitivity}%</p>
                <p className="text-xs text-muted-foreground">Sensitivity</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Model Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Accuracy</span>
                <span className="text-sm font-medium">{metrics.accuracy}%</span>
              </div>
              <Progress value={metrics.accuracy} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Sensitivity</span>
                <span className="text-sm font-medium">{metrics.sensitivity}%</span>
              </div>
              <Progress value={metrics.sensitivity} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm">Specificity</span>
                <span className="text-sm font-medium">{metrics.specificity}%</span>
              </div>
              <Progress value={metrics.specificity} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auto-Learning Notice */}
      <Card className="border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/20">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Brain className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-green-700 dark:text-green-300">Continuous Learning Enabled</p>
              <p className="text-muted-foreground mt-1">
                Every validated respiratory recording contributes to FRDE™ model improvement. 
                The system automatically learns from new data patterns to enhance detection accuracy.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Training History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Training Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { date: '2024-01-18', samples: 1250, improvement: '+0.3%' },
              { date: '2024-01-15', samples: 890, improvement: '+0.5%' },
              { date: '2024-01-10', samples: 2100, improvement: '+1.2%' },
            ].map((session, i) => (
              <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm">{session.date}</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-muted-foreground">{session.samples} samples</span>
                  <Badge variant="outline" className="text-green-600">
                    {session.improvement}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
