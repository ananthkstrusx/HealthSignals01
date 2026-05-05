
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Settings, Play, Upload, Download, Database, BarChart3, Target } from 'lucide-react';

const TrainingInterface: React.FC = () => {
  const [activeModel, setActiveModel] = useState('medalpaca');
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingData, setTrainingData] = useState({
    inputText: '',
    expectedOutput: '',
    metadata: '{}'
  });

  const models = {
    medalpaca: { name: 'MedAlpaca', color: 'blue', status: 'ready' },
    phi4: { name: 'Phi-4', color: 'purple', status: 'training' },
    gemma: { name: 'Gemma Flash', color: 'green', status: 'ready' },
    medflamingo: { name: 'Med-Flamingo', color: 'orange', status: 'ready' }
  };

  const handleStartTraining = () => {
    setIsTraining(true);
    // Simulate training progress
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          setIsTraining(false);
          clearInterval(interval);
          return 100;
        }
        return prev + 5;
      });
    }, 1000);
  };

  const handleAddTrainingData = () => {
    console.log('Adding training data:', { activeModel, ...trainingData });
    setTrainingData({ inputText: '', expectedOutput: '', metadata: '{}' });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            LLM Interpretation & Training Interface
          </CardTitle>
          <CardDescription>
            Advanced training controls for neuropsychiatry LLM orchestration system
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-4 items-center">
            <Label>Select Model:</Label>
            <Select value={activeModel} onValueChange={setActiveModel}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(models).map(([key, model]) => (
                  <SelectItem key={key} value={key}>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-${model.color}-700`}>
                        {model.name}
                      </Badge>
                      <span className="text-xs text-gray-500">({model.status})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4" />
              Training Data Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inputText">Input Text</Label>
              <Textarea
                id="inputText"
                placeholder="Enter training input..."
                value={trainingData.inputText}
                onChange={(e) => setTrainingData(prev => ({ ...prev, inputText: e.target.value }))}
                className="min-h-[100px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="expectedOutput">Expected Output</Label>
              <Textarea
                id="expectedOutput"
                placeholder="Enter expected output..."
                value={trainingData.expectedOutput}
                onChange={(e) => setTrainingData(prev => ({ ...prev, expectedOutput: e.target.value }))}
                className="min-h-[100px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="metadata">Metadata (JSON)</Label>
              <Input
                id="metadata"
                placeholder='{"category": "clinical", "difficulty": "medium"}'
                value={trainingData.metadata}
                onChange={(e) => setTrainingData(prev => ({ ...prev, metadata: e.target.value }))}
              />
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleAddTrainingData} className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Add Data
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Export Dataset
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Target className="h-4 w-4" />
              Fine-tuning Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Learning Rate</Label>
                <Input type="number" placeholder="0.0001" step="0.0001" />
              </div>
              <div className="space-y-2">
                <Label>Batch Size</Label>
                <Input type="number" placeholder="8" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Epochs</Label>
                <Input type="number" placeholder="3" />
              </div>
              <div className="space-y-2">
                <Label>LoRA Rank</Label>
                <Input type="number" placeholder="16" />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Training Strategy</Label>
              <Select defaultValue="peft">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="peft">PEFT (Parameter Efficient)</SelectItem>
                  <SelectItem value="full">Full Fine-tuning</SelectItem>
                  <SelectItem value="lora">LoRA Adaptation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={handleStartTraining} 
              disabled={isTraining}
              className="w-full flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              {isTraining ? 'Training in Progress...' : 'Start Training'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <BarChart3 className="h-4 w-4" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-900 text-sm mb-1">MedAlpaca</h4>
              <div className="text-xs text-blue-800">
                <div>Accuracy: 94.2%</div>
                <div>Loss: 0.087</div>
                <div>Last Trained: 2h ago</div>
              </div>
            </div>
            
            <div className="bg-united-navy/10 p-4 rounded-lg border border-united-navy/30">
              <h4 className="font-semibold text-united-navy dark:text-white text-sm mb-1">Phi-4</h4>
              <div className="text-xs text-united-navy/80 dark:text-white/80">
                <div>Accuracy: 91.8%</div>
                <div>Loss: 0.124</div>
                <div>Training: {trainingProgress}%</div>
              </div>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h4 className="font-semibold text-green-900 text-sm mb-1">Gemma Flash</h4>
              <div className="text-xs text-green-800">
                <div>Accuracy: 96.1%</div>
                <div>Loss: 0.054</div>
                <div>Last Trained: 4h ago</div>
              </div>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <h4 className="font-semibold text-orange-900 text-sm mb-1">Med-Flamingo</h4>
              <div className="text-xs text-orange-800">
                <div>Accuracy: 89.7%</div>
                <div>Loss: 0.156</div>
                <div>Last Trained: 6h ago</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TrainingInterface;
