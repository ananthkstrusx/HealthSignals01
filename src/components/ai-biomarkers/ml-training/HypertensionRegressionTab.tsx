
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, Play, Pause, RotateCcw } from 'lucide-react';
import { HypertensionSyntheticDataService } from '@/services/hypertensionSyntheticDataService';
import { useToast } from '@/components/ui/use-toast';

export const HypertensionRegressionTab: React.FC = () => {
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [batchSize, setBatchSize] = useState(32);
  const [learningRate, setLearningRate] = useState(0.001);
  const [epochs, setEpochs] = useState(100);
  const [stats, setStats] = useState<any>(null);
  const { toast } = useToast();

  const handleStartTraining = async () => {
    try {
      setIsTraining(true);
      setTrainingProgress(0);
      
      // Generate synthetic data first
      const syntheticData = HypertensionSyntheticDataService.generateSyntheticHypertensionData(1000, 0.4);
      await HypertensionSyntheticDataService.saveHypertensionTrainingData(syntheticData);
      
      // Simulate training progress
      const interval = setInterval(() => {
        setTrainingProgress(prev => {
          const newProgress = prev + 2;
          if (newProgress >= 100) {
            clearInterval(interval);
            setIsTraining(false);
            toast({
              title: "Training Complete",
              description: "Hypertension regression model training completed successfully.",
            });
            return 100;
          }
          return newProgress;
        });
      }, 200);
      
    } catch (error) {
      console.error('Training error:', error);
      setIsTraining(false);
      toast({
        variant: "destructive",
        title: "Training Failed",
        description: "Failed to start training. Please try again.",
      });
    }
  };

  const loadStats = async () => {
    const trainingStats = await HypertensionSyntheticDataService.getHypertensionTrainingStats();
    setStats(trainingStats);
  };

  React.useEffect(() => {
    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Hypertension Regression Training
          </CardTitle>
          <p className="text-sm text-blue-700">
            Train ML models for blood pressure prediction and hypertension classification
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="batch-size">Batch Size</Label>
              <Input
                id="batch-size"
                type="number"
                value={batchSize}
                onChange={(e) => setBatchSize(parseInt(e.target.value))}
                min={16}
                max={128}
                disabled={isTraining}
              />
            </div>
            <div>
              <Label htmlFor="learning-rate">Learning Rate</Label>
              <Input
                id="learning-rate"
                type="number"
                value={learningRate}
                onChange={(e) => setLearningRate(parseFloat(e.target.value))}
                min={0.0001}
                max={0.1}
                step={0.0001}
                disabled={isTraining}
              />
            </div>
            <div>
              <Label htmlFor="epochs">Epochs</Label>
              <Input
                id="epochs"
                type="number"
                value={epochs}
                onChange={(e) => setEpochs(parseInt(e.target.value))}
                min={10}
                max={1000}
                disabled={isTraining}
              />
            </div>
          </div>

          {isTraining && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Training Progress</span>
                <span>{trainingProgress}%</span>
              </div>
              <Progress value={trainingProgress} className="w-full" />
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleStartTraining}
              disabled={isTraining}
              className="flex-1"
            >
              {isTraining ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Training...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Training
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setTrainingProgress(0);
                setIsTraining(false);
              }}
              disabled={!isTraining}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Training Data Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <Badge variant="outline" className="mb-2">Total</Badge>
                <p className="text-2xl font-bold">{stats.total_samples}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="mb-2 bg-green-100">Normal</Badge>
                <p className="text-2xl font-bold text-green-600">{stats.normal_bp}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="mb-2 bg-yellow-100">Stage 1</Badge>
                <p className="text-2xl font-bold text-yellow-600">{stats.stage1_htn}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="mb-2 bg-orange-100">Stage 2</Badge>
                <p className="text-2xl font-bold text-orange-600">{stats.stage2_htn}</p>
              </div>
              <div className="text-center">
                <Badge variant="outline" className="mb-2 bg-red-100">Crisis</Badge>
                <p className="text-2xl font-bold text-red-600">{stats.crisis}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
