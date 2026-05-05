import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Database, 
  TrendingUp, 
  CheckCircle2, 
  Zap,
  Target,
  Activity,
  Droplet,
  FlaskConical,
  Heart,
  AlertCircle,
  FileText,
  Settings2,
  BarChart3
} from 'lucide-react';
import { enhancedBiomarkerFineTuningService } from '@/services/enhancedBiomarkerFineTuningService';
import { toast } from 'sonner';

interface TrainingProgress {
  phase: string;
  percentage: number;
  message: string;
  biomarker?: string;
  error?: string;
}

interface FDATarget {
  biomarker: string;
  bias_target: string;
  cv_target: string;
  sd_target: string;
}

const EnhancedBiomarkerFineTuningPanel: React.FC = () => {
  const [datasetSize, setDatasetSize] = useState(5000);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<TrainingProgress | null>(null);
  const [trainingStats, setTrainingStats] = useState<any>(null);
  
  // Dataset configuration
  const [includeRealDatasets, setIncludeRealDatasets] = useState(true);
  const [includeSynthetic, setIncludeSynthetic] = useState(true);
  const [includeProprietary, setIncludeProprietary] = useState(true);
  
  const fdaTargets: FDATarget[] = [
    { biomarker: 'Hemoglobin (Hb)', bias_target: '≤0.5 g/dL', cv_target: '≤7%', sd_target: 'N/A' },
    { biomarker: 'HbA1c', bias_target: '≤0.3-0.4%', cv_target: '≤5%', sd_target: 'N/A' },
    { biomarker: 'Blood Pressure (Systolic)', bias_target: '≤5 mmHg', cv_target: 'N/A', sd_target: '≤8 mmHg' },
    { biomarker: 'Blood Pressure (Diastolic)', bias_target: '≤5 mmHg', cv_target: 'N/A', sd_target: '≤8 mmHg' },
    { biomarker: 'Total Cholesterol', bias_target: '≤8-15%', cv_target: '≤10%', sd_target: 'N/A' },
  ];

  const startFineTuning = async () => {
    if (!includeRealDatasets && !includeSynthetic && !includeProprietary) {
      toast.error('Select at least one dataset source');
      return;
    }

    setIsGenerating(true);
    setTrainingStats(null);
    
    try {
      const sessionId = await enhancedBiomarkerFineTuningService.startFineTuning({
        datasetSize,
        includeRealDatasets: includeRealDatasets,
        includeSynthetic: includeSynthetic,
        includeProprietary: includeProprietary,
        biomarkers: ['hemoglobin', 'hba1c', 'blood_pressure', 'cholesterol']
      });

      // Subscribe to progress updates
      enhancedBiomarkerFineTuningService.subscribeToProgress(sessionId, (progressUpdate) => {
        setProgress(progressUpdate);
        
        if (progressUpdate.phase === 'completed') {
          const stats = enhancedBiomarkerFineTuningService.getStats(sessionId);
          setTrainingStats(stats);
          setIsGenerating(false);
          toast.success('Fine-tuning completed successfully!');
        }
      });

      toast.success('Fine-tuning started!');
    } catch (error) {
      console.error('Failed to start fine-tuning:', error);
      toast.error('Failed to start fine-tuning');
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 via-blue-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-900">
            <Brain className="h-6 w-6" />
            Enhanced Biomarker Fine-Tuning - FDA Aligned
          </CardTitle>
          <p className="text-sm text-purple-700 mt-2">
            Multi-modal training with real datasets (Mendeley Hb, PPG-BP), synthetic augmentation, 
            and proprietary formula outputs. Designed for FDA-level variance compliance.
          </p>
        </CardHeader>
      </Card>

      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" />
            Configuration
          </TabsTrigger>
          <TabsTrigger value="fda-targets" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            FDA Targets
          </TabsTrigger>
          <TabsTrigger value="results" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Results
          </TabsTrigger>
        </TabsList>

        {/* Configuration Tab */}
        <TabsContent value="config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dataset Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Dataset Size */}
              <div className="space-y-2">
                <Label htmlFor="dataset-size">Target Dataset Size</Label>
                <Input
                  id="dataset-size"
                  type="number"
                  value={datasetSize}
                  onChange={(e) => setDatasetSize(parseInt(e.target.value) || 1000)}
                  min={1000}
                  max={50000}
                  step={1000}
                />
                <p className="text-xs text-muted-foreground">
                  Recommended: 5,000-20,000 for balanced training
                </p>
              </div>

              <Separator />

              {/* Data Sources */}
              <div className="space-y-3">
                <Label>Data Sources</Label>
                
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Database className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium">Real Datasets</p>
                      <p className="text-xs text-muted-foreground">Mendeley Hb, PPG-BP Dataset</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeRealDatasets}
                    onChange={(e) => setIncludeRealDatasets(e.target.checked)}
                    className="w-4 h-4"
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="font-medium">Synthetic Augmentation</p>
                      <p className="text-xs text-muted-foreground">Demographics, edge cases, signal quality variations</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeSynthetic}
                    onChange={(e) => setIncludeSynthetic(e.target.checked)}
                    className="w-4 h-4"
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Brain className="h-5 w-5 text-indigo-600" />
                    <div>
                      <p className="font-medium">Proprietary Predictions</p>
                      <p className="text-xs text-muted-foreground">Current formula outputs with confidence scores</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeProprietary}
                    onChange={(e) => setIncludeProprietary(e.target.checked)}
                    className="w-4 h-4"
                  />
                </div>
              </div>

              <Separator />

              {/* Start Button */}
              <Button 
                onClick={startFineTuning}
                disabled={isGenerating}
                className="w-full"
                size="lg"
              >
                {isGenerating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                    Generating Training Data...
                  </>
                ) : (
                  <>
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Start Fine-Tuning ({datasetSize.toLocaleString()} samples)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Progress Display */}
          {progress && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 animate-pulse" />
                  Training Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{progress.message}</span>
                    <span className="font-medium">{progress.percentage.toFixed(1)}%</span>
                  </div>
                  <Progress value={progress.percentage} className="h-2" />
                  {progress.biomarker && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Droplet className="h-3 w-3" />
                      <span>Processing: {progress.biomarker}</span>
                    </div>
                  )}
                </div>

                {progress.error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-600 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      {progress.error}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* FDA Targets Tab */}
        <TabsContent value="fda-targets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                FDA Compliance Targets
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Regulatory performance benchmarks for each biomarker
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {fdaTargets.map((target, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {target.biomarker.includes('Hb') && <Droplet className="h-5 w-5 text-red-600" />}
                        {target.biomarker.includes('Blood Pressure') && <Heart className="h-5 w-5 text-blue-600" />}
                        {target.biomarker.includes('Cholesterol') && <FlaskConical className="h-5 w-5 text-purple-600" />}
                        <h4 className="font-semibold">{target.biomarker}</h4>
                      </div>
                      <Badge variant="outline">FDA Target</Badge>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Bias Target</p>
                        <p className="font-medium">{target.bias_target}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">CV Target</p>
                        <p className="font-medium">{target.cv_target}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">SD Target</p>
                        <p className="font-medium">{target.sd_target}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Feature Coverage Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Signal Features & Demographics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <h5 className="font-semibold">Population Coverage</h5>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Age: 18-80 (Gaussian 40-70)</li>
                    <li>• Sex: M/F balanced</li>
                    <li>• Skin Tone: Fitzpatrick 1-6</li>
                    <li>• BMI: 18-40 kg/m²</li>
                    <li>• Diabetes: 30-40% prevalence</li>
                  </ul>
                </div>
                
                <div className="space-y-2">
                  <h5 className="font-semibold">Signal Features</h5>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• rPPG/PPG: Red/IR channels</li>
                    <li>• Pulse morphology: peaks, notches</li>
                    <li>• HRV: SDNN, RMSSD, LF/HF</li>
                    <li>• Motion artifact: 0-10%</li>
                    <li>• Signal quality: 0-1 score</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Results Tab */}
        <TabsContent value="results" className="space-y-4">
          {trainingStats ? (
            <>
              {/* Dataset Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Dataset Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">
                        {trainingStats.totalSamples?.toLocaleString() || '0'}
                      </p>
                      <p className="text-sm text-muted-foreground">Total Samples</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-2xl font-bold text-green-600">
                        {trainingStats.realDatasetCount?.toLocaleString() || '0'}
                      </p>
                      <p className="text-sm text-muted-foreground">Real Dataset</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-2xl font-bold text-purple-600">
                        {trainingStats.syntheticCount?.toLocaleString() || '0'}
                      </p>
                      <p className="text-sm text-muted-foreground">Synthetic</p>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <p className="text-2xl font-bold text-indigo-600">
                        {trainingStats.proprietaryCount?.toLocaleString() || '0'}
                      </p>
                      <p className="text-sm text-muted-foreground">Proprietary</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* FDA Compliance Results */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    FDA Compliance Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {trainingStats.fdaCompliance?.map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <p className="font-medium capitalize">{item.biomarker}</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Badge variant={item.compliant ? 'default' : 'secondary'}>
                            {item.compliant ? 'Compliant' : 'In Progress'}
                          </Badge>
                          <span className="text-muted-foreground">
                            Bias: {item.bias || 'N/A'} | CV: {item.cv || 'N/A'}
                          </span>
                        </div>
                      </div>
                      {item.compliant ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Demographic Distribution */}
              {trainingStats.demographics && (
                <Card>
                  <CardHeader>
                    <CardTitle>Demographic Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <h5 className="font-semibold mb-2">Skin Tone</h5>
                        {Object.entries(trainingStats.demographics.fitzpatrick || {}).map(([type, count]) => (
                          <div key={type} className="flex justify-between">
                            <span>Type {type}</span>
                            <span>{(count as number).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div>
                        <h5 className="font-semibold mb-2">Age Groups</h5>
                        {Object.entries(trainingStats.demographics.ageGroups || {}).map(([group, count]) => (
                          <div key={group} className="flex justify-between">
                            <span>{group}</span>
                            <span>{(count as number).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div>
                        <h5 className="font-semibold mb-2">Comorbidities</h5>
                        {Object.entries(trainingStats.demographics.comorbidities || {}).map(([condition, count]) => (
                          <div key={condition} className="flex justify-between">
                            <span>{condition}</span>
                            <span>{(count as number).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Start fine-tuning to see results and FDA compliance metrics
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EnhancedBiomarkerFineTuningPanel;
