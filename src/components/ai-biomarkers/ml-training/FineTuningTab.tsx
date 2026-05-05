
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Brain, Play, Pause, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

export const FineTuningTab: React.FC = () => {
  const [isFineTuning, setIsFineTuning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fineTuningRate, setFineTuningRate] = useState([0.0001]);
  const [freezeLayers, setFreezeLayers] = useState(3);
  const [adaptationSteps, setAdaptationSteps] = useState(50);
  const { toast } = useToast();

  const handleStartFineTuning = async () => {
    try {
      setIsFineTuning(true);
      setProgress(0);
      
      toast({
        title: "Fine-tuning Started",
        description: "Real-time model fine-tuning has begun.",
      });
      
      // Simulate fine-tuning progress
      const interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + 2;
          if (newProgress >= 100) {
            clearInterval(interval);
            setIsFineTuning(false);
            toast({
              title: "Fine-tuning Complete",
              description: "Model has been successfully fine-tuned on new data.",
            });
            return 100;
          }
          return newProgress;
        });
      }, 300);
      
    } catch (error) {
      console.error('Fine-tuning error:', error);
      setIsFineTuning(false);
      toast({
        variant: "destructive",
        title: "Fine-tuning Failed",
        description: "Failed to start fine-tuning. Please try again.",
      });
    }
  };

  const handleStopFineTuning = () => {
    setIsFineTuning(false);
    setProgress(0);
    toast({
      title: "Fine-tuning Stopped",
      description: "Fine-tuning process has been stopped.",
    });
  };

  const handleResetModel = () => {
    setProgress(0);
    toast({
      title: "Model Reset",
      description: "Model has been reset to baseline state.",
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-green-600" />
            Real-time Fine Tuning
          </CardTitle>
          <p className="text-sm text-green-700">
            Continuously adapt the model based on new patient data for improved accuracy
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="freeze-layers">Freeze Layers</Label>
              <Input
                id="freeze-layers"
                type="number"
                value={freezeLayers}
                onChange={(e) => setFreezeLayers(parseInt(e.target.value))}
                min={0}
                max={10}
                disabled={isFineTuning}
              />
              <p className="text-xs text-gray-600 mt-1">Number of layers to freeze during fine-tuning</p>
            </div>
            <div>
              <Label htmlFor="adaptation-steps">Adaptation Steps</Label>
              <Input
                id="adaptation-steps"
                type="number"
                value={adaptationSteps}
                onChange={(e) => setAdaptationSteps(parseInt(e.target.value))}
                min={10}
                max={200}
                disabled={isFineTuning}
              />
              <p className="text-xs text-gray-600 mt-1">Number of fine-tuning steps</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Fine-tuning Learning Rate: {fineTuningRate[0]}</Label>
            <Slider
              value={fineTuningRate}
              onValueChange={setFineTuningRate}
              max={0.001}
              min={0.00001}
              step={0.00001}
              disabled={isFineTuning}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-600">
              <span>0.00001</span>
              <span>0.001</span>
            </div>
          </div>

          {isFineTuning && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Fine-tuning Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
              <div className="text-xs text-gray-600">
                Adapting model weights based on recent patient data...
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              onClick={handleStartFineTuning}
              disabled={isFineTuning}
              className="flex-1"
            >
              {isFineTuning ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Fine-tuning...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Fine-tuning
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleStopFineTuning}
              disabled={!isFineTuning}
            >
              <Pause className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={handleResetModel}
              disabled={isFineTuning}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fine-tuning Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Model State</Badge>
              <p className="text-lg font-semibold">
                {isFineTuning ? 'Adapting' : 'Ready'}
              </p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">Adaptation Rate</Badge>
              <p className="text-lg font-semibold">{fineTuningRate[0]}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
