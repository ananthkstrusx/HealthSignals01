import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Brain, Play, Pause, RotateCcw, Settings, TrendingUp, Database, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { BiomarkerLLMPipeline } from './llm-interpretation/BiomarkerLLMPipeline';

const LLMFineTuningPanel: React.FC = () => {
  const { toast } = useToast();
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [selectedScenario, setSelectedScenario] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  
  const scenarios = [
    {
      id: 'lower_bmi_high_sbp',
      title: 'Lower BMI + High SBP',
      description: 'Fine-tune for patients with lower BMI and SBP {\'>\'}  180',
      icon: '📊',
      config: {
        target_bmi_range: '18.5-24.9',
        target_sbp_threshold: 180,
        focus: 'hypertension_management'
      }
    },
    {
      id: 'higher_bmi_high_sbp',
      title: 'Higher BMI + High SBP',
      description: 'Fine-tune for patients with higher BMI and SBP {\'>\'}  180',
      icon: '⚖️',
      config: {
        target_bmi_range: '30+',
        target_sbp_threshold: 180,
        focus: 'dual_management'
      }
    },
    {
      id: 'general_cardiovascular',
      title: 'General Cardiovascular',
      description: 'Comprehensive cardiovascular risk assessment and recommendations',
      icon: '❤️',
      config: {
        target_bmi_range: 'all',
        target_sbp_threshold: 'variable',
        focus: 'comprehensive_care'
      }
    }
  ];

  const handleStartTraining = () => {
    if (!selectedScenario) {
      toast({
        title: "Selection Required",
        description: "Please select a fine-tuning scenario first.",
        variant: "destructive",
      });
      return;
    }

    setIsTraining(true);
    setTrainingProgress(0);

    // Simulate training progress
    const progressInterval = setInterval(() => {
      setTrainingProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setIsTraining(false);
          toast({
            title: "Training Complete",
            description: "LLM interpretation has been completed successfully.",
          });
          return 100;
        }
        return prev + Math.random() * 10;
      });
    }, 1000);

    toast({
      title: "Training Started",
      description: "LLM interpretation process has begun.",
    });
  };

  const handlePauseTraining = () => {
    setIsTraining(false);
    toast({
      title: "Training Paused",
      description: "Fine-tuning process has been paused.",
    });
  };

  const handleResetTraining = () => {
    setIsTraining(false);
    setTrainingProgress(0);
    toast({
      title: "Training Reset",
      description: "Training progress has been reset.",
    });
  };

  const selectedScenarioData = scenarios.find(s => s.id === selectedScenario);

  return (
    <div className="space-y-6">
      <BiomarkerLLMPipeline />
      
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            LLM Fine-Tuning Scenarios
            <Badge variant="outline" className="text-purple-700">
              Specialized Training
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-purple-700">
            Fine-tune language models for specific patient scenarios with BMI and blood pressure parameters
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {scenarios.map((scenario) => (
          <Card 
            key={scenario.id}
            className={`cursor-pointer transition-all ${
              selectedScenario === scenario.id 
                ? 'border-blue-500 bg-blue-50' 
                : 'hover:border-blue-300 hover:bg-blue-25'
            }`}
            onClick={() => setSelectedScenario(scenario.id)}
          >
            <CardContent className="p-4">
              <div className="text-center space-y-2">
                <div className="text-2xl">{scenario.icon}</div>
                <h3 className="font-semibold text-sm">{scenario.title}</h3>
                <p className="text-xs text-gray-600">{scenario.description}</p>
                {selectedScenario === scenario.id && (
                  <Badge variant="default" className="mt-2">Selected</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedScenarioData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configuration: {selectedScenarioData.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium">BMI Range</Label>
                <p className="text-sm text-gray-600">{selectedScenarioData.config.target_bmi_range}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">SBP Threshold</Label>
                <p className="text-sm text-gray-600">{selectedScenarioData.config.target_sbp_threshold}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Focus Area</Label>
                <p className="text-sm text-gray-600 capitalize">{selectedScenarioData.config.focus.replace('_', ' ')}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-prompt">Custom Training Prompt (Optional)</Label>
              <Textarea
                id="custom-prompt"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Enter additional training instructions or specific requirements..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Training Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={handleStartTraining} 
              disabled={isTraining || !selectedScenario}
              className="flex-1"
            >
              <Play className="h-4 w-4 mr-2" />
              Start Fine-tuning
            </Button>
            
            {isTraining && (
              <Button 
                onClick={handlePauseTraining}
                variant="outline"
              >
                <Pause className="h-4 w-4 mr-2" />
                Pause
              </Button>
            )}
            
            <Button 
              onClick={handleResetTraining}
              variant="outline"
              disabled={trainingProgress === 0}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </div>

          {(isTraining || trainingProgress > 0) && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Training Progress</span>
                <span>{Math.round(trainingProgress)}%</span>
              </div>
              <Progress value={trainingProgress} className="w-full" />
              
              {isTraining && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                  <span>Fine-tuning in progress...</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Training Data Sources
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Biomarker Datasets</span>
                <Badge variant="outline">15,432 samples</Badge>
              </div>
              <div className="flex justify-between">
                <span>Clinical Guidelines</span>
                <Badge variant="outline">98 documents</Badge>
              </div>
              <div className="flex justify-between">
                <span>Patient Outcomes</span>
                <Badge variant="outline">8,765 records</Badge>
              </div>
              <div className="flex justify-between">
                <span>Expert Annotations</span>
                <Badge variant="outline">12,543 entries</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Model Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Accuracy</span>
                <Badge variant="default">94.2%</Badge>
              </div>
              <div className="flex justify-between">
                <span>Precision</span>
                <Badge variant="default">91.8%</Badge>
              </div>
              <div className="flex justify-between">
                <span>Recall</span>
                <Badge variant="default">93.5%</Badge>
              </div>
              <div className="flex justify-between">
                <span>F1-Score</span>
                <Badge variant="default">92.6%</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LLMFineTuningPanel;
