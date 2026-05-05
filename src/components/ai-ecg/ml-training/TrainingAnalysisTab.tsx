import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Play, Pause, Square, Settings, Database, BarChart3 } from 'lucide-react';
import { useEcgMlTraining } from '@/hooks/useEcgMlTraining';
import { useToast } from '@/hooks/use-toast';

export function TrainingAnalysisTab() {
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [configName, setConfigName] = useState('');
  const [modelType, setModelType] = useState('CNN-LSTM');
  const [datasetConfig, setDatasetConfig] = useState({
    dataset: 'MIT-BIH',
    splitRatio: 0.8,
    augmentation: true,
    batchSize: 32
  });
  
  const { saveConfig, startTrainingSession, loading } = useEcgMlTraining();
  const { toast } = useToast();

  const handleStartTraining = async () => {
    if (!configName.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a configuration name',
        variant: 'destructive',
      });
      return;
    }

    const config = {
      config_name: configName,
      model_type: modelType,
      training_parameters: {
        epochs: 100,
        learning_rate: 0.001,
        optimizer: 'Adam',
        loss_function: 'CrossEntropyLoss'
      },
      dataset_config: datasetConfig,
      training_status: 'initializing'
    };

    const savedConfig = await saveConfig(config);
    if (savedConfig) {
      const session = {
        config_id: savedConfig.id,
        session_name: `${configName}_session_${new Date().toISOString().split('T')[0]}`,
        model_architecture: {
          type: modelType,
          layers: modelType === 'CNN-LSTM' ? ['Conv1D', 'MaxPool1D', 'LSTM', 'Dense'] : ['Transformer', 'MultiHeadAttention', 'FeedForward'],
          parameters: 2500000
        },
        training_data_stats: {
          total_samples: 48000,
          training_samples: 38400,
          validation_samples: 9600
        },
        training_metrics: {},
        validation_metrics: {},
        training_progress: 0,
        status: 'running'
      };

      const startedSession = await startTrainingSession(session);
      if (startedSession) {
        setIsTraining(true);
        // Simulate training progress
        simulateTraining();
      }
    }
  };

  const simulateTraining = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 5;
      if (progress >= 100) {
        progress = 100;
        setIsTraining(false);
        clearInterval(interval);
        toast({
          title: 'Training Complete',
          description: 'Model training has finished successfully',
        });
      }
      setTrainingProgress(progress);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Training Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Training Configuration
          </CardTitle>
          <CardDescription>
            Configure your ECG model training parameters
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="config-name">Configuration Name</Label>
              <Input
                id="config-name"
                placeholder="e.g., Arrhythmia_Detection_v1"
                value={configName}
                onChange={(e) => setConfigName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model-type">Model Architecture</Label>
              <Select value={modelType} onValueChange={setModelType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select model type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CNN-LSTM">CNN-LSTM</SelectItem>
                  <SelectItem value="Transformer">Transformer</SelectItem>
                  <SelectItem value="TSMixer">TSMixer</SelectItem>
                  <SelectItem value="Bayesian-CNN">Bayesian CNN</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Dataset</Label>
              <Select 
                value={datasetConfig.dataset} 
                onValueChange={(value) => setDatasetConfig(prev => ({...prev, dataset: value}))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MIT-BIH">MIT-BIH Arrhythmia</SelectItem>
                  <SelectItem value="PhysioNet">PhysioNet Challenge</SelectItem>
                  <SelectItem value="PTB-XL">PTB-XL Database</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Train/Val Split</Label>
              <Select 
                value={datasetConfig.splitRatio.toString()} 
                onValueChange={(value) => setDatasetConfig(prev => ({...prev, splitRatio: parseFloat(value)}))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.7">70/30</SelectItem>
                  <SelectItem value="0.8">80/20</SelectItem>
                  <SelectItem value="0.9">90/10</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Batch Size</Label>
              <Select 
                value={datasetConfig.batchSize.toString()} 
                onValueChange={(value) => setDatasetConfig(prev => ({...prev, batchSize: parseInt(value)}))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="16">16</SelectItem>
                  <SelectItem value="32">32</SelectItem>
                  <SelectItem value="64">64</SelectItem>
                  <SelectItem value="128">128</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button 
              onClick={handleStartTraining} 
              disabled={isTraining || loading}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Training
            </Button>
            {isTraining && (
              <Button 
                variant="outline" 
                onClick={() => setIsTraining(false)}
                className="flex items-center gap-2"
              >
                <Pause className="h-4 w-4" />
                Pause
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Training Progress */}
      {isTraining && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Training Progress
              <Badge variant="default">Running</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Overall Progress</span>
                  <span>{Math.round(trainingProgress)}%</span>
                </div>
                <Progress value={trainingProgress} className="h-2" />
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="space-y-1">
                  <div className="text-muted-foreground">Current Epoch</div>
                  <div className="font-medium">{Math.floor(trainingProgress)} / 100</div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground">Training Loss</div>
                  <div className="font-medium">{(0.5 - trainingProgress * 0.004).toFixed(4)}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground">Validation Accuracy</div>
                  <div className="font-medium">{(0.85 + trainingProgress * 0.001).toFixed(3)}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dataset Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Dataset Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">MIT-BIH Arrhythmia Database</h4>
              <p className="text-sm text-muted-foreground">
                48 half-hour excerpts of two-channel ambulatory ECG recordings, 
                obtained from 47 subjects studied by the BIH Arrhythmia Laboratory.
              </p>
              <div className="flex gap-2">
                <Badge variant="secondary">109,446 beats</Badge>
                <Badge variant="secondary">360 Hz</Badge>
                <Badge variant="secondary">15 classes</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Data Preprocessing</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Bandpass filtering (0.5-40 Hz)</li>
                <li>• R-peak detection and segmentation</li>
                <li>• Normalization and resampling</li>
                <li>• Data augmentation (noise, scaling)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
