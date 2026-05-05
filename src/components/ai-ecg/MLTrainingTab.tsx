
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Brain, Database, Users, Settings, Lock, Play, Zap } from 'lucide-react';
import { useMLAccess } from '@/hooks/useMLAccess';
import { useToast } from '@/components/ui/use-toast';

const MLTrainingTab: React.FC = () => {
  const { hasMLAccess, loading } = useMLAccess();
  const { toast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState('synthetic-data');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [datasetSize, setDatasetSize] = useState(1000);
  const [selectedEthnicity, setSelectedEthnicity] = useState('mixed');
  const [selectedCondition, setSelectedCondition] = useState('normal');
  const [selectedGender, setSelectedGender] = useState('mixed');
  const [ageRange, setAgeRange] = useState({ min: 15, max: 82 });

  const handleGenerateSyntheticData = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    try {
      // Simulate data generation
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsGenerating(false);
            toast({
              title: "Synthetic Data Generated",
              description: `Generated ${datasetSize} ECG samples for ${selectedEthnicity} ethnicity`,
            });
            return 100;
          }
          return prev + 2;
        });
      }, 100);
      
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      setIsGenerating(false);
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: "Failed to generate synthetic ECG data",
      });
    }
  };

  const handleStartTraining = async () => {
    setIsTraining(true);
    setProgress(0);
    
    try {
      // Simulate training
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsTraining(false);
            toast({
              title: "Training Complete",
              description: "ECG ML model training completed successfully",
            });
            return 100;
          }
          return prev + 1;
        });
      }, 150);
      
    } catch (error) {
      console.error('Error training model:', error);
      setIsTraining(false);
      toast({
        variant: "destructive",
        title: "Training Failed",
        description: "Failed to train ECG ML model",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
            <p>Loading permissions...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasMLAccess) {
    return (
      <div className="space-y-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-8 text-center">
            <Lock className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-900 mb-2">Access Restricted</h3>
            <p className="text-red-700">
              ECG ML Training requires ML Researcher privileges. Contact your administrator for access.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            ECG ML Training & Fine-tuning
            <Badge variant="outline" className="text-purple-700">
              Global Population
            </Badge>
          </CardTitle>
          <p className="text-sm text-purple-700">
            Generate synthetic ECG data and fine-tune ML models for global population
          </p>
        </CardHeader>
      </Card>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="synthetic-data" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Synthetic Data Generation
          </TabsTrigger>
          <TabsTrigger value="fine-tuning" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Model Fine-tuning
          </TabsTrigger>
        </TabsList>

        <TabsContent value="synthetic-data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Synthetic ECG Data Generation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dataset-size">Dataset Size</Label>
                  <Input
                    id="dataset-size"
                    type="number"
                    value={datasetSize}
                    onChange={(e) => setDatasetSize(parseInt(e.target.value))}
                    min={100}
                    max={10000}
                    disabled={isGenerating}
                  />
                </div>
                <div>
                  <Label htmlFor="ethnicity">Ethnicity</Label>
                  <Select value={selectedEthnicity} onValueChange={setSelectedEthnicity} disabled={isGenerating}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">Mixed (All Ethnicities)</SelectItem>
                      <SelectItem value="caucasian">Caucasian</SelectItem>
                      <SelectItem value="asian">Asian</SelectItem>
                      <SelectItem value="african">African</SelectItem>
                      <SelectItem value="hispanic">Hispanic</SelectItem>
                      <SelectItem value="indian">Indian</SelectItem>
                      <SelectItem value="middle-eastern">Middle Eastern</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="condition">Cardiac Condition</Label>
                  <Select value={selectedCondition} onValueChange={setSelectedCondition} disabled={isGenerating}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="atrial-fib">Atrial Fibrillation</SelectItem>
                      <SelectItem value="ventricular-tach">Ventricular Tachycardia</SelectItem>
                      <SelectItem value="brady">Bradycardia</SelectItem>
                      <SelectItem value="tachy">Tachycardia</SelectItem>
                      <SelectItem value="pvcs">PVCs</SelectItem>
                      <SelectItem value="mixed">Mixed Conditions</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={selectedGender} onValueChange={setSelectedGender} disabled={isGenerating}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mixed">Mixed</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="age-min">Min Age</Label>
                  <Input
                    id="age-min"
                    type="number"
                    value={ageRange.min}
                    onChange={(e) => setAgeRange(prev => ({ ...prev, min: parseInt(e.target.value) }))}
                    min={15}
                    max={82}
                    disabled={isGenerating}
                  />
                </div>
                <div>
                  <Label htmlFor="age-max">Max Age</Label>
                  <Input
                    id="age-max"
                    type="number"
                    value={ageRange.max}
                    onChange={(e) => setAgeRange(prev => ({ ...prev, max: parseInt(e.target.value) }))}
                    min={15}
                    max={82}
                    disabled={isGenerating}
                  />
                </div>
              </div>

              {isGenerating && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Generating Synthetic ECG Data...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              <Button 
                onClick={handleGenerateSyntheticData}
                disabled={isGenerating}
                className="w-full"
              >
                {isGenerating ? (
                  <>
                    <Zap className="h-4 w-4 mr-2 animate-spin" />
                    Generating Data...
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4 mr-2" />
                    Generate Synthetic ECG Data
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fine-tuning" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model Fine-tuning</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  Fine-tune the ECG ML model using generated synthetic data for better accuracy across different populations and conditions.
                </p>
              </div>

              {isTraining && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Fine-tuning ECG Model...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              <Button 
                onClick={handleStartTraining}
                disabled={isTraining}
                className="w-full"
              >
                {isTraining ? (
                  <>
                    <Zap className="h-4 w-4 mr-2 animate-spin" />
                    Fine-tuning Model...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Start Fine-tuning
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MLTrainingTab;
