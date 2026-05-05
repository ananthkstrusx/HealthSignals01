
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Play, Pause, Settings } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export const TimeSeriesCNNTab: React.FC = () => {
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [sequenceLength, setSequenceLength] = useState(128);
  const [kernelSize, setKernelSize] = useState(3);
  const [filters, setFilters] = useState(64);
  const { toast } = useToast();

  const handleStartTraining = async () => {
    try {
      setIsTraining(true);
      setTrainingProgress(0);
      
      // Simulate CNN training
      const interval = setInterval(() => {
        setTrainingProgress(prev => {
          const newProgress = prev + 1.5;
          if (newProgress >= 100) {
            clearInterval(interval);
            setIsTraining(false);
            toast({
              title: "CNN Training Complete",
              description: "Time-series CNN model training completed successfully.",
            });
            return 100;
          }
          return newProgress;
        });
      }, 150);
      
    } catch (error) {
      console.error('CNN Training error:', error);
      setIsTraining(false);
      toast({
        variant: "destructive",
        title: "Training Failed",
        description: "Failed to start CNN training. Please try again.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-600" />
            1D CNN Time-Series Training
          </CardTitle>
          <p className="text-sm text-purple-700">
            Train convolutional neural networks for time-series SpectraSense signal analysis
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="sequence-length">Sequence Length</Label>
              <Input
                id="sequence-length"
                type="number"
                value={sequenceLength}
                onChange={(e) => setSequenceLength(parseInt(e.target.value))}
                min={64}
                max={512}
                disabled={isTraining}
              />
            </div>
            <div>
              <Label htmlFor="kernel-size">Kernel Size</Label>
              <Input
                id="kernel-size"
                type="number"
                value={kernelSize}
                onChange={(e) => setKernelSize(parseInt(e.target.value))}
                min={1}
                max={7}
                disabled={isTraining}
              />
            </div>
            <div>
              <Label htmlFor="filters">Filters</Label>
              <Input
                id="filters"
                type="number"
                value={filters}
                onChange={(e) => setFilters(parseInt(e.target.value))}
                min={32}
                max={256}
                disabled={isTraining}
              />
            </div>
          </div>

          {isTraining && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>CNN Training Progress</span>
                <span>{Math.round(trainingProgress)}%</span>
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
                  Training CNN...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start CNN Training
                </>
              )}
            </Button>
            <Button variant="outline" disabled={isTraining}>
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CNN Architecture</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>Input Layer</span>
              <Badge variant="outline">{sequenceLength} × 3</Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>Conv1D + ReLU</span>
              <Badge variant="outline">{filters} filters, kernel={kernelSize}</Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>MaxPooling1D</span>
              <Badge variant="outline">pool_size=2</Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>Conv1D + ReLU</span>
              <Badge variant="outline">{filters * 2} filters, kernel={kernelSize}</Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>GlobalAveragePooling1D</span>
              <Badge variant="outline">Feature extraction</Badge>
            </div>
            <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
              <span>Dense + Sigmoid</span>
              <Badge variant="outline">Output: 2 classes</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
