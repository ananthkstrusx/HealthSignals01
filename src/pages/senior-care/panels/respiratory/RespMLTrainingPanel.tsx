import { Brain, Database, Zap, TrendingUp, Activity, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export function RespMLTrainingPanel() {
  // Mock ML training data
  const trainingStats = {
    totalSamples: 12458,
    validatedSamples: 9834,
    modelVersion: '2.4.1',
    lastTraining: '2024-01-14',
    accuracy: 94.2,
    sensitivity: 92.8,
    specificity: 95.1,
    trainingProgress: 100,
    nextScheduledTraining: '2024-01-21'
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                Respiratory ML Training
              </CardTitle>
              <CardDescription>
                FRDE™ model training and performance metrics
              </CardDescription>
            </div>
            <Badge className="bg-purple-100 text-purple-700">Super User Only</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Model Info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <Database className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                <p className="text-xl font-bold">{trainingStats.totalSamples.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total Samples</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <Activity className="h-5 w-5 mx-auto mb-2 text-green-500" />
                <p className="text-xl font-bold">{trainingStats.validatedSamples.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Validated</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <Zap className="h-5 w-5 mx-auto mb-2 text-yellow-500" />
                <p className="text-xl font-bold">v{trainingStats.modelVersion}</p>
                <p className="text-xs text-muted-foreground">Model Version</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <RefreshCw className="h-5 w-5 mx-auto mb-2 text-purple-500" />
                <p className="text-xl font-bold">{trainingStats.lastTraining}</p>
                <p className="text-xs text-muted-foreground">Last Training</p>
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Model Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Accuracy</span>
                  <span className="font-bold text-green-600">{trainingStats.accuracy}%</span>
                </div>
                <Progress value={trainingStats.accuracy} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Sensitivity</span>
                  <span className="font-bold text-blue-600">{trainingStats.sensitivity}%</span>
                </div>
                <Progress value={trainingStats.sensitivity} className="h-2" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Specificity</span>
                  <span className="font-bold text-purple-600">{trainingStats.specificity}%</span>
                </div>
                <Progress value={trainingStats.specificity} className="h-2" />
              </div>
            </CardContent>
          </Card>

          {/* Training Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Training Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div>
                  <p className="font-medium text-sm">Next Scheduled Training</p>
                  <p className="text-xs text-muted-foreground">{trainingStats.nextScheduledTraining}</p>
                </div>
                <Button size="sm" variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retrain Now
                </Button>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1">
                  <Database className="h-4 w-4 mr-2" />
                  Export Training Data
                </Button>
                <Button variant="outline" className="flex-1">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  View Training Logs
                </Button>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}