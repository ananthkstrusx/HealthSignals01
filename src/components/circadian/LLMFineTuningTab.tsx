
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Database, Settings, Play, Pause, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface FineTuningConfig {
  modelName: string;
  batchSize: number;
  learningRate: number;
  epochs: number;
  datasetSize: number;
  peftConfig: {
    r: number;
    alpha: number;
    dropout: number;
  };
}

interface TrainingMetrics {
  epoch: number;
  loss: number;
  accuracy: number;
  perplexity: number;
  nudgingQuality: number;
  trustCalibration: number;
}

export const LLMFineTuningTab: React.FC = () => {
  const { toast } = useToast();
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [trainingMetrics, setTrainingMetrics] = useState<TrainingMetrics[]>([]);
  const [activeTab, setActiveTab] = useState('config');
  
  const [config, setConfig] = useState<FineTuningConfig>({
    modelName: 'Qwen2.5-7B-Instruct',
    batchSize: 8,
    learningRate: 0.0001,
    epochs: 50,
    datasetSize: 1000,
    peftConfig: {
      r: 64,
      alpha: 16,
      dropout: 0.1
    }
  });

  const [datasetConfig, setDatasetConfig] = useState({
    csvVectorSamples: 800,
    chronotypeAnnotations: 200,
    nudgingDecisionLogs: 500,
    molecularOverlayTags: 300,
    trustCalibrationTiers: 150,
    syntheticAdversarialSamples: 100
  });

  const startFineTuning = async () => {
    setIsTraining(true);
    setProgress(0);
    setCurrentEpoch(0);
    setTrainingMetrics([]);
    
    toast({
      title: "Fine-tuning Started",
      description: "Qwen2.5-7B-Instruct fine-tuning for CSV-to-RAI nudging has begun",
    });

    // Simulate training progress
    const totalEpochs = config.epochs;
    const interval = setInterval(() => {
      setCurrentEpoch(prev => {
        const newEpoch = prev + 1;
        const newProgress = (newEpoch / totalEpochs) * 100;
        setProgress(newProgress);
        
        // Add training metrics
        const metrics: TrainingMetrics = {
          epoch: newEpoch,
          loss: Math.max(0.1, 2.5 - (newEpoch * 0.04) + (Math.random() * 0.1)),
          accuracy: Math.min(0.98, 0.4 + (newEpoch * 0.01) + (Math.random() * 0.02)),
          perplexity: Math.max(1.2, 25 - (newEpoch * 0.4) + (Math.random() * 0.5)),
          nudgingQuality: Math.min(0.95, 0.3 + (newEpoch * 0.012) + (Math.random() * 0.02)),
          trustCalibration: Math.min(0.92, 0.5 + (newEpoch * 0.008) + (Math.random() * 0.015))
        };
        
        setTrainingMetrics(prev => [...prev, metrics]);
        
        if (newEpoch >= totalEpochs) {
          clearInterval(interval);
          setIsTraining(false);
          toast({
            title: "Fine-tuning Complete",
            description: "Qwen2.5 model has been successfully fine-tuned for circadian nudging",
          });
        }
        
        return newEpoch;
      });
    }, 1000);
  };

  const stopFineTuning = () => {
    setIsTraining(false);
    toast({
      title: "Fine-tuning Stopped",
      description: "Training has been paused and can be resumed later",
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            LLM Interpretation: Qwen2.5-7B-Instruct
            <Badge variant="outline" className="text-purple-700">
              CSV-to-RAI Precision Nudging
            </Badge>
          </CardTitle>
          <p className="text-sm text-purple-700">
            Fine-tune Qwen2.5 for personalized circadian nudging with molecular benchmarks and faith-cognition trust modulation
          </p>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Configuration
          </TabsTrigger>
          <TabsTrigger value="dataset" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Dataset Schema
          </TabsTrigger>
          <TabsTrigger value="training" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            Training
          </TabsTrigger>
          <TabsTrigger value="metrics" className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Metrics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="model-name">Model Name</Label>
                  <Input
                    id="model-name"
                    value={config.modelName}
                    onChange={(e) => setConfig({...config, modelName: e.target.value})}
                    disabled={isTraining}
                  />
                </div>
                <div>
                  <Label htmlFor="batch-size">Batch Size</Label>
                  <Input
                    id="batch-size"
                    type="number"
                    value={config.batchSize}
                    onChange={(e) => setConfig({...config, batchSize: parseInt(e.target.value)})}
                    disabled={isTraining}
                  />
                </div>
                <div>
                  <Label htmlFor="learning-rate">Learning Rate</Label>
                  <Input
                    id="learning-rate"
                    type="number"
                    step="0.0001"
                    value={config.learningRate}
                    onChange={(e) => setConfig({...config, learningRate: parseFloat(e.target.value)})}
                    disabled={isTraining}
                  />
                </div>
                <div>
                  <Label htmlFor="epochs">Epochs</Label>
                  <Input
                    id="epochs"
                    type="number"
                    value={config.epochs}
                    onChange={(e) => setConfig({...config, epochs: parseInt(e.target.value)})}
                    disabled={isTraining}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">PEFT Configuration</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="peft-r">Rank (r)</Label>
                    <Input
                      id="peft-r"
                      type="number"
                      value={config.peftConfig.r}
                      onChange={(e) => setConfig({
                        ...config,
                        peftConfig: {...config.peftConfig, r: parseInt(e.target.value)}
                      })}
                      disabled={isTraining}
                    />
                  </div>
                  <div>
                    <Label htmlFor="peft-alpha">Alpha</Label>
                    <Input
                      id="peft-alpha"
                      type="number"
                      value={config.peftConfig.alpha}
                      onChange={(e) => setConfig({
                        ...config,
                        peftConfig: {...config.peftConfig, alpha: parseInt(e.target.value)}
                      })}
                      disabled={isTraining}
                    />
                  </div>
                  <div>
                    <Label htmlFor="peft-dropout">Dropout</Label>
                    <Input
                      id="peft-dropout"
                      type="number"
                      step="0.1"
                      value={config.peftConfig.dropout}
                      onChange={(e) => setConfig({
                        ...config,
                        peftConfig: {...config.peftConfig, dropout: parseFloat(e.target.value)}
                      })}
                      disabled={isTraining}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dataset" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Dataset Composition</CardTitle>
              <p className="text-sm text-gray-600">
                Structured dataset for CSV-to-RAI nudging fine-tuning
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="csv-vectors">CSV Phase Samples</Label>
                  <Input
                    id="csv-vectors"
                    type="number"
                    value={datasetConfig.csvVectorSamples}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      csvVectorSamples: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">SpectraSense-CircadianEncoder outputs (JSON)</p>
                </div>
                <div>
                  <Label htmlFor="chronotype-annotations">Chronotype Annotations</Label>
                  <Input
                    id="chronotype-annotations"
                    type="number"
                    value={datasetConfig.chronotypeAnnotations}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      chronotypeAnnotations: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">ChronoCluster labels (JSON)</p>
                </div>
                <div>
                  <Label htmlFor="nudging-logs">Nudging Decision Logs</Label>
                  <Input
                    id="nudging-logs"
                    type="number"
                    value={datasetConfig.nudgingDecisionLogs}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      nudgingDecisionLogs: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">RAIOrchestrator outputs (YAML)</p>
                </div>
                <div>
                  <Label htmlFor="molecular-overlay">Molecular Overlay Tags</Label>
                  <Input
                    id="molecular-overlay"
                    type="number"
                    value={datasetConfig.molecularOverlayTags}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      molecularOverlayTags: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">PhaseOverlayEngine + GTEx (JSON)</p>
                </div>
                <div>
                  <Label htmlFor="trust-calibration">Trust Calibration Tiers</Label>
                  <Input
                    id="trust-calibration"
                    type="number"
                    value={datasetConfig.trustCalibrationTiers}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      trustCalibrationTiers: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">GraceLink scores (JSON)</p>
                </div>
                <div>
                  <Label htmlFor="synthetic-adversarial">Synthetic Adversarial Samples</Label>
                  <Input
                    id="synthetic-adversarial"
                    type="number"
                    value={datasetConfig.syntheticAdversarialSamples}
                    onChange={(e) => setDatasetConfig({
                      ...datasetConfig,
                      syntheticAdversarialSamples: parseInt(e.target.value)
                    })}
                    disabled={isTraining}
                  />
                  <p className="text-xs text-gray-500 mt-1">SigKernel paths, edge cases</p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Prompt Template Structure</h4>
                <Textarea
                  value={`{
  "input": {
    "csv_vector": [0.12, 0.84, ...],
    "chronotype": "Evening",
    "cognition_score": 0.72,
    "faith_context": "Vaishnavite",
    "trust_calibration": "Moderate",
    "gene_alignment": ["BMAL1", "PER3"],
    "overlay_summary": "Low rhythm volatility, GTEx-aligned"
  },
  "instruction": "Generate a personalized nudging message explaining bedtime adjustment with respect to faith and cognitive resilience."
}`}
                  rows={12}
                  readOnly
                  className="bg-white text-sm"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Control</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Button
                  onClick={startFineTuning}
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
                      Start Fine-tuning
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={stopFineTuning}
                  disabled={!isTraining}
                >
                  <Pause className="h-4 w-4 mr-2" />
                  Stop
                </Button>
              </div>

              {isTraining && (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span>Training Progress</span>
                    <span>{currentEpoch}/{config.epochs} epochs</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                  <div className="text-xs text-gray-600">
                    Fine-tuning Qwen2.5 for CSV-to-RAI nudging precision...
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="text-center">
                  <Badge variant="outline" className="mb-2">Training Status</Badge>
                  <p className="text-lg font-semibold">
                    {isTraining ? 'Training' : 'Ready'}
                  </p>
                </div>
                <div className="text-center">
                  <Badge variant="outline" className="mb-2">Model Architecture</Badge>
                  <p className="text-lg font-semibold">Qwen2.5-7B + PEFT</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              {trainingMetrics.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <Badge variant="outline" className="mb-2">Loss</Badge>
                      <p className="text-lg font-semibold">
                        {trainingMetrics[trainingMetrics.length - 1]?.loss.toFixed(3) || 'N/A'}
                      </p>
                    </div>
                    <div className="text-center">
                      <Badge variant="outline" className="mb-2">Accuracy</Badge>
                      <p className="text-lg font-semibold">
                        {((trainingMetrics[trainingMetrics.length - 1]?.accuracy || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="text-center">
                      <Badge variant="outline" className="mb-2">Nudging Quality</Badge>
                      <p className="text-lg font-semibold">
                        {((trainingMetrics[trainingMetrics.length - 1]?.nudgingQuality || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <Badge variant="outline" className="mb-2">Perplexity</Badge>
                      <p className="text-lg font-semibold">
                        {trainingMetrics[trainingMetrics.length - 1]?.perplexity.toFixed(2) || 'N/A'}
                      </p>
                    </div>
                    <div className="text-center">
                      <Badge variant="outline" className="mb-2">Trust Calibration</Badge>
                      <p className="text-lg font-semibold">
                        {((trainingMetrics[trainingMetrics.length - 1]?.trustCalibration || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                  <p>No training metrics available yet</p>
                  <p className="text-sm">Start fine-tuning to see metrics</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LLMFineTuningTab;
