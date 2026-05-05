import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, Settings, Play, Download, Upload, Lock, Users, Globe, Calendar, Database } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';
import { useToast } from '@/hooks/use-toast';

const LLMInterpretationPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [hasAccess, setHasAccess] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [selectedPromptCategory, setSelectedPromptCategory] = useState('clinical');
  const [selectedDemographic, setSelectedDemographic] = useState('all');
  const [customPrompt, setCustomPrompt] = useState('');
  const [trainingProgress, setTrainingProgress] = useState(0);

  // SECURITY FIX: Use role-based authorization instead of hardcoded emails
  const { hasRestrictedAccess } = useRestrictedFeatureAccess();

  useEffect(() => {
    setHasAccess(hasRestrictedAccess);
  }, [user]);

  const promptCategories = {
    clinical: {
      title: 'Clinical Interpretation & Annotation',
      prompts: [
        "Given this retinal scan, identify early signs of diabetic retinopathy and explain the confidence level of each marker.",
        "Summarize anomalies in the optic nerve region and correlate with glaucoma risk factors.",
        "Classify the fundus image into severity tiers using Forecura's biomarker taxonomy."
      ]
    },
    biomarker: {
      title: 'Biomarker Estimation & Predictive Modeling',
      prompts: [
        "Estimate the likelihood of macular degeneration progression based on pixel-level vascular patterns.",
        "Generate a structured report comparing retinal thickness against age-adjusted benchmarks.",
        "Predict systemic disease indicators (e.g., hypertension, anemia) from eye scan features using Forecura's ML pipeline."
      ]
    },
    regulatory: {
      title: 'Regulatory & Stakeholder Narratives',
      prompts: [
        "Draft a CDSCO-compliant summary of AI-derived eye biomarkers with defensible thresholds and validation metrics.",
        "Translate ML outputs into ISO-ready documentation for clinical trials and device registration.",
        "Generate a stakeholder-friendly explanation of how Forecura's AI detects retinal anomalies with 95% specificity."
      ]
    },
    multimodal: {
      title: 'Multimodal Fusion & Contextual Reasoning',
      prompts: [
        "Fuse patient history (text) with retinal scan (image) to generate a risk stratification narrative.",
        "Explain how Forecura's AI reconciles conflicting signals across OCT and fundus modalities.",
        "Generate a decision-support prompt for ophthalmologists based on multimodal inputs and Forecura's clinical ruleset."
      ]
    },
    debugging: {
      title: 'Debugging, Tuning & Model Feedback',
      prompts: [
        "Highlight false positives in retinal hemorrhage detection and suggest tuning parameters for LoRA.",
        "Compare outputs from Axolotl-tuned LLaMA vs. baseline model on Forecura's annotated dataset.",
        "Generate a prompt to test edge-case scenarios in pediatric eye scans with low-light artifacts."
      ]
    }
  };

  const demographics = {
    all: { label: 'All Populations', icon: Globe },
    ethnicity: {
      label: 'Ethnicity-Specific',
      subgroups: [
        'European (EUR)', 'African (AFR)', 'East Asian (EAS)', 'South Asian (SAS)',
        'Middle Eastern/North African (MENA)', 'Latino/Hispanic (AMR)', 
        'Indigenous/Native', 'Admixed Populations'
      ]
    },
    age: {
      label: 'Age-Stratified',
      subgroups: [
        'Pediatric (0-12 years)', 'Adolescents (13-18 years)', 'Young Adults (19-35 years)',
        'Middle Age (36-55 years)', 'Senior Adults (56-75 years)', 'Elderly (75+ years)'
      ]
    },
    gender: {
      label: 'Gender-Inclusive',
      subgroups: ['Male', 'Female', 'Non-binary', 'Transgender']
    }
  };

  const startFineTuning = async () => {
    if (!hasAccess) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this feature",
        variant: "destructive"
      });
      return;
    }

    setIsTraining(true);
    setTrainingProgress(0);

    // Simulate training progress
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsTraining(false);
          toast({
            title: "Interpretation Complete",
            description: "LLM model has been successfully configured for eye analysis interpretation",
          });
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 800);
  };

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <Lock className="w-12 h-12 mx-auto mb-4 text-red-500" />
            <h3 className="text-lg font-semibold text-red-900 mb-2">Access Restricted</h3>
            <p className="text-red-700 mb-4">
              This LLM Interpretation module is restricted to authorized personnel only.
            </p>
            <div className="space-y-2 text-sm text-red-600">
              <p>Contact your administrator for access.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="border-purple-200 bg-purple-50">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Brain className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-purple-900 text-sm sm:text-base">
                LLM Interpretation for Eye Analysis
              </h3>
              <p className="text-xs sm:text-sm text-purple-700 mt-1">
                Advanced model interpretation with Axolotl/LLaMA-Factory for equitable AI across all demographics
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="prompts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 h-auto">
          <TabsTrigger value="prompts" className="text-xs sm:text-sm p-2 sm:p-3">
            <Database className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Prompt</span> Library
          </TabsTrigger>
          <TabsTrigger value="demographics" className="text-xs sm:text-sm p-2 sm:p-3">
            <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Demographics
          </TabsTrigger>
          <TabsTrigger value="training" className="text-xs sm:text-sm p-2 sm:p-3">
            <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Training
          </TabsTrigger>
          <TabsTrigger value="models" className="text-xs sm:text-sm p-2 sm:p-3">
            <Brain className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Models
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prompts" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base">Curated Prompt Library</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={selectedPromptCategory} onValueChange={setSelectedPromptCategory}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select prompt category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(promptCategories).map(([key, category]) => (
                    <SelectItem key={key} value={key}>{category.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="space-y-3">
                <h4 className="font-medium text-sm">
                  {promptCategories[selectedPromptCategory as keyof typeof promptCategories].title}
                </h4>
                {promptCategories[selectedPromptCategory as keyof typeof promptCategories].prompts.map((prompt, index) => (
                  <div key={index} className="p-3 border rounded-lg bg-gray-50">
                    <p className="text-xs sm:text-sm text-gray-700 mb-2">{prompt}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" className="text-xs h-7">
                        <Upload className="w-3 h-3 mr-1" />
                        Use
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs h-7">
                        <Settings className="w-3 h-3 mr-1" />
                        Tune
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-sm">Custom Prompt</h4>
                <Textarea
                  placeholder="Enter your custom prompt for fine-tuning..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="min-h-[80px] text-sm"
                />
                <Button size="sm" disabled={!customPrompt.trim()}>
                  <Upload className="w-3 h-3 mr-1" />
                  Add to Training Set
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="demographics" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                Equitable AI Training Across Demographics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(demographics).filter(([key]) => key !== 'all').map(([key, demo]) => (
                  <Card key={key} className="border-blue-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        {demo.label}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {'subgroups' in demo && demo.subgroups.map((subgroup, index) => (
                        <div key={index} className="flex justify-between items-center text-xs">
                          <span className="truncate mr-2">{subgroup}</span>
                          <Badge variant="outline" className="text-xs">
                            {Math.floor(Math.random() * 500) + 100} samples
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-900">Fairness Metrics</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div className="text-center">
                      <div className="text-lg font-bold text-green-600">0.95</div>
                      <div>Demographic Parity</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-green-600">0.92</div>
                      <div>Equal Opportunity</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-green-600">0.94</div>
                      <div>Equalized Odds</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-green-600">0.96</div>
                      <div>Calibration</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Model Training Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Training Parameters</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span>Base Model</span>
                      <span className="font-medium">LLaMA-3.1-8B-Instruct</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fine-tuning Method</span>
                      <span className="font-medium">LoRA (r=16, α=32)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Learning Rate</span>
                      <span className="font-medium">2e-4</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Batch Size</span>
                      <span className="font-medium">4 (gradient accumulation: 8)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Max Steps</span>
                      <span className="font-medium">1000</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Dataset Configuration</h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span>Training Samples</span>
                      <span className="font-medium">12,847</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Validation Samples</span>
                      <span className="font-medium">3,211</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Test Samples</span>
                      <span className="font-medium">1,606</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sequence Length</span>
                      <span className="font-medium">2048 tokens</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Data Augmentation</span>
                      <span className="font-medium">Enabled</span>
                    </div>
                  </div>
                </div>
              </div>

              {isTraining && (
                <div className="space-y-3 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-blue-700">Training in Progress</span>
                  </div>
                  <Progress value={trainingProgress} className="h-2" />
                  <div className="flex justify-between text-xs text-blue-600">
                    <span>Step {Math.floor(trainingProgress * 10)}/1000</span>
                    <span>{trainingProgress.toFixed(1)}% Complete</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <Button 
                  onClick={startFineTuning}
                  disabled={isTraining}
                  className="flex-1 sm:flex-initial"
                >
                  <Play className="w-4 h-4 mr-2" />
                  {isTraining ? 'Training...' : 'Start Fine-tuning'}
                </Button>
                <Button variant="outline" className="flex-1 sm:flex-initial">
                  <Download className="w-4 h-4 mr-2" />
                  Export Config
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <Brain className="w-4 h-4" />
                Available Models & Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {[
                  {
                    name: 'Forecura-Eye-LLaMA-3.1-8B',
                    status: 'Production',
                    accuracy: 94.2,
                    f1_score: 0.91,
                    last_updated: '2024-01-15',
                    specialty: 'General Eye Analysis'
                  },
                  {
                    name: 'Forecura-DR-Specialist-7B',
                    status: 'Active',
                    accuracy: 96.8,
                    f1_score: 0.94,
                    last_updated: '2024-01-10',
                    specialty: 'Diabetic Retinopathy'
                  },
                  {
                    name: 'Forecura-Glaucoma-Expert-7B',
                    status: 'Active',
                    accuracy: 95.1,
                    f1_score: 0.92,
                    last_updated: '2024-01-08',
                    specialty: 'Glaucoma Detection'
                  },
                  {
                    name: 'Forecura-Pediatric-Eye-5B',
                    status: 'Training',
                    accuracy: 89.7,
                    f1_score: 0.87,
                    last_updated: '2024-01-12',
                    specialty: 'Pediatric Eye Conditions'
                  }
                ].map((model, index) => (
                  <Card key={index} className="border-gray-200">
                    <CardHeader className="pb-2">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <CardTitle className="text-sm">{model.name}</CardTitle>
                        <Badge variant={model.status === 'Production' ? 'default' : model.status === 'Active' ? 'secondary' : 'outline'}>
                          {model.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-gray-600">{model.specialty}</p>
                      
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-gray-500">Accuracy</span>
                          <div className="font-medium text-green-600">{model.accuracy}%</div>
                        </div>
                        <div>
                          <span className="text-gray-500">F1 Score</span>
                          <div className="font-medium text-blue-600">{model.f1_score}</div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Updated {model.last_updated}
                        </span>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="text-xs h-6 px-2">
                            Deploy
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs h-6 px-2">
                            Retrain
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LLMInterpretationPanel;