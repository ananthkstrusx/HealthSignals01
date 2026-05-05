
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Brain, Database, Settings, Play, Zap, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';

const MLImagingTrainingTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess, loading } = useMLAccess();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [datasetSize, setDatasetSize] = useState(500);
  const [selectedImageType, setSelectedImageType] = useState('x-ray');
  const [selectedCondition, setSelectedCondition] = useState('normal');
  const [selectedEthnicity, setSelectedEthnicity] = useState('mixed');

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
              title: "Synthetic Imaging Data Generated",
              description: `Generated ${datasetSize} ${selectedImageType} images for ${selectedCondition} condition`,
            });
            return 100;
          }
          return prev + 2;
        });
      }, 100);
      
    } catch (error) {
      console.error('Error generating synthetic imaging data:', error);
      setIsGenerating(false);
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: "Failed to generate synthetic imaging data",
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
              description: "Imaging ML model fine-tuning completed successfully",
            });
            return 100;
          }
          return prev + 1;
        });
      }, 200);
      
    } catch (error) {
      console.error('Error training imaging model:', error);
      setIsTraining(false);
      toast({
        variant: "destructive",
        title: "Training Failed",
        description: "Failed to fine-tune imaging ML model",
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
              Imaging ML Training requires ML Researcher privileges. Contact your administrator for access.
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
            Medical Imaging ML Training & Fine-tuning
            <Badge variant="outline" className="text-purple-700">
              Global Population
            </Badge>
          </CardTitle>
          <p className="text-sm text-purple-700">
            Generate synthetic medical imaging data and fine-tune ML models for improved diagnostic accuracy
          </p>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Synthetic Medical Imaging Data Generation</CardTitle>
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
                max={5000}
                disabled={isGenerating}
              />
            </div>
            <div>
              <Label htmlFor="image-type">Image Type</Label>
              <Select value={selectedImageType} onValueChange={setSelectedImageType} disabled={isGenerating}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="x-ray">X-Ray</SelectItem>
                  <SelectItem value="ct">CT Scan</SelectItem>
                  <SelectItem value="mri">MRI</SelectItem>
                  <SelectItem value="ultrasound">Ultrasound</SelectItem>
                  <SelectItem value="mixed">Mixed Types</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="condition">Medical Condition</Label>
              <Select value={selectedCondition} onValueChange={setSelectedCondition} disabled={isGenerating}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="pneumonia">Pneumonia</SelectItem>
                  <SelectItem value="covid">COVID-19</SelectItem>
                  <SelectItem value="tuberculosis">Tuberculosis</SelectItem>
                  <SelectItem value="cancer">Cancer</SelectItem>
                  <SelectItem value="fracture">Fracture</SelectItem>
                  <SelectItem value="mixed">Mixed Conditions</SelectItem>
                </SelectContent>
              </Select>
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

          {isGenerating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Generating Synthetic Medical Images...</span>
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
                Generate Synthetic Medical Images
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Model Fine-tuning</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-800">
              Fine-tune the medical imaging ML model using generated synthetic data for better diagnostic accuracy across different populations and conditions.
            </p>
          </div>

          {isTraining && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Fine-tuning Medical Imaging Model...</span>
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
    </div>
  );
};

export default MLImagingTrainingTab;
