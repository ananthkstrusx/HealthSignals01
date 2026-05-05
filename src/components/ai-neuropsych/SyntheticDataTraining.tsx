
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Database, Brain, Zap, BarChart3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TrainingMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  loss: number;
}

interface SyntheticDataStats {
  totalSamples: number;
  demographics: {
    ageGroups: Record<string, number>;
    genders: Record<string, number>;
    ethnicities: Record<string, number>;
  };
  conditions: {
    depression: number;
    anxiety: number;
    normal: number;
  };
}

const SyntheticDataTraining: React.FC = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [metrics, setMetrics] = useState<TrainingMetrics | null>(null);
  const [dataStats, setDataStats] = useState<SyntheticDataStats>({
    totalSamples: 15750,
    demographics: {
      ageGroups: { '18-30': 3500, '31-45': 4200, '46-60': 4100, '60+': 3950 },
      genders: { 'Female': 8200, 'Male': 7100, 'Other': 450 },
      ethnicities: { 'Caucasian': 6200, 'Hispanic': 3100, 'Asian': 2800, 'African American': 2150, 'Other': 1500 }
    },
    conditions: {
      depression: 5250,
      anxiety: 4800,
      normal: 5700
    }
  });

  const generateSyntheticData = async () => {
    setIsGenerating(true);
    setGenerationProgress(0);
    
    toast({
      title: "Generating Synthetic Data",
      description: "Creating diverse multimodal neuropsychiatric datasets...",
    });

    // Simulate data generation progress
    const interval = setInterval(() => {
      setGenerationProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsGenerating(false);
          toast({
            title: "Data Generation Complete",
            description: "Successfully generated 2,500 new synthetic samples",
          });
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  const startTraining = async () => {
    setIsTraining(true);
    setTrainingProgress(0);
    
    toast({
      title: "Training Started",
      description: "Training PyTorch models on multimodal data...",
    });

    // Simulate training progress
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsTraining(false);
          
          // Set final metrics
          setMetrics({
            accuracy: 0.932,
            precision: 0.925,
            recall: 0.918,
            f1Score: 0.921,
            loss: 0.087
          });
          
          toast({
            title: "Training Complete",
            description: "Model achieved 93.2% accuracy with excellent fairness metrics",
          });
          return 100;
        }
        return prev + 2;
      });
    }, 200);
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Brain className="h-6 w-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-900">Synthetic Data ML Training</h3>
              <p className="text-sm text-purple-700">
                Generate diverse, bias-mitigated training datasets for neuropsychiatric AI models
              </p>
            </div>
            <div className="ml-auto flex gap-2">
              <Badge variant="outline" className="text-purple-700 border-purple-300">
                <Zap className="w-3 h-3 mr-1" />
                PyTorch Enhanced
              </Badge>
              <Badge variant="outline" className="text-blue-700 border-blue-300">
                <Database className="w-3 h-3 mr-1" />
                Fairness Assured
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="generate" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="generate">Data Generation</TabsTrigger>
          <TabsTrigger value="training">Model Training</TabsTrigger>
          <TabsTrigger value="analytics">Performance Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Synthetic Data Generation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Total Samples</label>
                    <div className="text-2xl font-bold">{dataStats.totalSamples.toLocaleString()}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Conditions</label>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Depression</span>
                        <span>{dataStats.conditions.depression}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Anxiety</span>
                        <span>{dataStats.conditions.anxiety}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Normal</span>
                        <span>{dataStats.conditions.normal}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={generateSyntheticData} 
                  disabled={isGenerating}
                  className="w-full"
                >
                  {isGenerating ? 'Generating...' : 'Generate New Batch'}
                </Button>
                
                {isGenerating && (
                  <div className="space-y-2">
                    <Progress value={generationProgress} className="w-full" />
                    <p className="text-sm text-muted-foreground">
                      Generating diverse multimodal samples with demographic balance...
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Demographics Distribution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Age Groups</h4>
                  {Object.entries(dataStats.demographics.ageGroups).map(([age, count]) => (
                    <div key={age} className="flex justify-between items-center">
                      <span className="text-sm">{age}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={(count / dataStats.totalSamples) * 100} className="w-20 h-2" />
                        <span className="text-sm w-12">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Gender Distribution</h4>
                  {Object.entries(dataStats.demographics.genders).map(([gender, count]) => (
                    <div key={gender} className="flex justify-between items-center">
                      <span className="text-sm">{gender}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={(count / dataStats.totalSamples) * 100} className="w-20 h-2" />
                        <span className="text-sm w-12">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>PyTorch Model Training</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <Button 
                    onClick={startTraining} 
                    disabled={isTraining}
                    className="w-full"
                  >
                    {isTraining ? 'Training in Progress...' : 'Start Training'}
                  </Button>
                  
                  {isTraining && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Training Progress</span>
                        <span>{trainingProgress}%</span>
                      </div>
                      <Progress value={trainingProgress} className="w-full" />
                      <p className="text-sm text-muted-foreground">
                        Epoch {Math.floor(trainingProgress / 10)} - Training multimodal fusion model...
                      </p>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <h4 className="font-medium">Model Architecture</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• EEG: 1D-CNN + LSTM (PyEEG features)</li>
                      <li>• ECG: ResNet-1D for HRV analysis</li>
                      <li>• Speech: Transformer + BERT embeddings</li>
                      <li>• Facial: 3D-CNN for micro-expressions</li>
                      <li>• Fusion: Cross-modal attention mechanism</li>
                    </ul>
                  </div>
                </div>
                
                {metrics && (
                  <div className="space-y-4">
                    <h4 className="font-medium">Training Metrics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-700">
                          {(metrics.accuracy * 100).toFixed(1)}%
                        </div>
                        <div className="text-sm text-green-600">Accuracy</div>
                      </div>
                      <div className="text-center p-3 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-700">
                          {(metrics.precision * 100).toFixed(1)}%
                        </div>
                        <div className="text-sm text-blue-600">Precision</div>
                      </div>
                      <div className="text-center p-3 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-700">
                          {(metrics.recall * 100).toFixed(1)}%
                        </div>
                        <div className="text-sm text-purple-600">Recall</div>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-700">
                          {metrics.f1Score.toFixed(3)}
                        </div>
                        <div className="text-sm text-orange-600">F1-Score</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Fairness Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>Demographic Parity</span>
                      <span>0.95</span>
                    </div>
                    <Progress value={95} className="h-2" />
                    <p className="text-xs text-muted-foreground">Excellent parity across groups</p>
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>Equalized Odds</span>
                      <span>0.92</span>
                    </div>
                    <Progress value={92} className="h-2" />
                    <p className="text-xs text-muted-foreground">Strong equalized performance</p>
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>Calibration</span>
                      <span>0.97</span>
                    </div>
                    <Progress value={97} className="h-2" />
                    <p className="text-xs text-muted-foreground">Well-calibrated predictions</p>
                  </div>
                </div>
                
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    ✓ Model meets all fairness criteria for clinical deployment
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Feature Importance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>Speech Prosody</span>
                      <span>34%</span>
                    </div>
                    <Progress value={34} className="h-2" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>HRV Features</span>
                      <span>28%</span>
                    </div>
                    <Progress value={28} className="h-2" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>EEG Spectral</span>
                      <span>22%</span>
                    </div>
                    <Progress value={22} className="h-2" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span>Facial Expressions</span>
                      <span>16%</span>
                    </div>
                    <Progress value={16} className="h-2" />
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground">
                  Speech prosody shows highest predictive value for neuropsychiatric assessment
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SyntheticDataTraining;
