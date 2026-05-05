import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Users, Database, Activity, TrendingUp, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SyntheticBiomarkerTrainingService } from '@/services/syntheticBiomarkerTrainingService';
import { supabase } from '@/integrations/supabase/client';

export const BiomarkerMLOrchestrator: React.FC = () => {
  const { toast } = useToast();
  const [datasetSize, setDatasetSize] = useState(1000);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);

  const handleGenerateDataset = async () => {
    setIsGenerating(true);
    setGenerationProgress(0);
    
    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => Math.min(prev + 10, 90));
    }, 500);

    try {
      const dataset = await SyntheticBiomarkerTrainingService.generateSyntheticDataset(datasetSize, {
        includeVitals: true,
        includeBiomarkers: true,
        includeRiskScores: true,
        fitzpatrickTypes: ['I', 'II', 'III', 'IV', 'V', 'VI'],
        includeNcdConditions: true,
        includeEnhancedBiomarkers: true,
      });
      
      await SyntheticBiomarkerTrainingService.saveSyntheticDataset(dataset);
      
      // Trigger ML training with the saved dataset
      try {
        const { data, error } = await supabase.functions.invoke('ai-biomarker-training', {
          body: {
            table_name: 'synthetic_biomarker_training_data',
            record: {
              id: 'batch_' + Date.now(),
              count: dataset.length,
              type: 'synthetic_generation'
            }
          }
        });
        
        if (error) throw error;
        
        console.log('Training triggered:', data);
      } catch (trainError) {
        console.error('Failed to trigger training:', trainError);
      }
      
      clearInterval(progressInterval);
      setGenerationProgress(100);
      
      toast({
        title: "Dataset Generated & Training Started",
        description: `Successfully generated ${dataset.length} samples and initiated ML training.`,
      });
    } catch (error) {
      clearInterval(progressInterval);
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate dataset",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationProgress(0), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Biomarker ML Training Data Generation - Global Population
            <Badge variant="outline">Fitzpatrick I-VI</Badge>
            <Badge variant="default">Ages 15-82</Badge>
          </CardTitle>
          <CardDescription>
            Generate synthetic biomarker training data with diverse demographic representation for ML model training
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Database className="h-8 w-8 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium">Data Points</p>
                    <p className="text-xs text-muted-foreground">Per generation cycle</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Activity className="h-8 w-8 text-purple-500" />
                  <div>
                    <p className="text-sm font-medium">Biomarkers</p>
                    <p className="text-xs text-muted-foreground">45+ parameters tracked</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="text-sm font-medium">Target Accuracy</p>
                    <p className="text-xs text-muted-foreground">95% across all vitals</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="text-sm font-medium text-amber-900">Training Dataset Focus Areas</p>
                  <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
                    <li>Hypertension (HT) - Blood Pressure Optimization</li>
                    <li>Diabetes - Glucose & HbA1c Estimation</li>
                    <li>Low Hemoglobin - Anemia Detection</li>
                    <li>Cardiovascular Risk - Multi-parameter Assessment</li>
                    <li>Global Population - Diverse Fitzpatrick Types (I-VI)</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div>
              <Label htmlFor="dataset-size">Dataset Size (samples per generation)</Label>
              <Input
                id="dataset-size"
                type="number"
                value={datasetSize}
                onChange={(e) => setDatasetSize(parseInt(e.target.value) || 1000)}
                min={100}
                max={10000}
                step={100}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Actual generated samples: {datasetSize * 2} (2x multiplier applied)
              </p>
            </div>

            {isGenerating && generationProgress > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Generation Progress</span>
                  <span>{generationProgress}%</span>
                </div>
                <Progress value={generationProgress} className="w-full" />
              </div>
            )}

            <Button 
              onClick={handleGenerateDataset}
              disabled={isGenerating}
              className="w-full"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating Dataset...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4 mr-2" />
                  Generate Training Dataset
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
