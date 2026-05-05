
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Heart, Zap, Database } from 'lucide-react';
import { SyntheticEcgDataService } from '@/services/syntheticEcgDataService';

export const SyntheticECGIntegration: React.FC = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedData, setGeneratedData] = useState<any>(null);

  const handleGenerateECGData = async () => {
    setIsGenerating(true);
    setProgress(0);
    
    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await SyntheticEcgDataService.generateFromPrompt(
        'Generate a batch of synthetic 12-lead ECG signals at 500 Hz, with realistic PQRST morphology and controlled heart rates between 60 and 100 bpm.',
        50
      );

      clearInterval(progressInterval);
      setProgress(100);
      setGeneratedData(result);
      
      console.log('Generated synthetic ECG data:', result);
    } catch (error) {
      console.error('Error generating synthetic ECG data:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="border-red-200 bg-red-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-600" />
          Synthetic ECG Data Integration
          <Badge variant="secondary">ML Training Ready</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Generate synthetic ECG datasets for ML training and validation
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={handleGenerateECGData} 
            disabled={isGenerating}
            className="flex items-center gap-2"
          >
            <Zap className="h-4 w-4" />
            Generate Synthetic ECG Data
          </Button>
        </div>

        {isGenerating && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Generating ECG signals...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {generatedData && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-green-600" />
              <span className="font-medium">Generated Successfully</span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium">Total Samples:</p>
                <p>{generatedData.metadata.totalSamples}</p>
              </div>
              <div>
                <p className="font-medium">Lead Types:</p>
                <p>{generatedData.metadata.leadTypes}</p>
              </div>
              <div>
                <p className="font-medium">Generation Method:</p>
                <p>{generatedData.metadata.generationMethod}</p>
              </div>
              <div>
                <p className="font-medium">Data Source:</p>
                <p>{generatedData.metadata.dataSource}</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
