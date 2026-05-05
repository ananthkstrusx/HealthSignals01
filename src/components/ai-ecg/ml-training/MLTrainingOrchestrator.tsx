
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Brain, Database, Zap } from 'lucide-react';
import { SyntheticBiomarkerTrainingService, SyntheticDataOptions } from '@/services/syntheticBiomarkerTrainingService';

const MLTrainingOrchestrator: React.FC = () => {
  const [datasetSize, setDatasetSize] = useState(1000);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateDataset = async () => {
    try {
      setIsGenerating(true);
      
      const options: SyntheticDataOptions = {
        includeVitals: true,
        includeBiomarkers: true,
        includeRiskScores: true,
        fitzpatrickTypes: ['I', 'II', 'III', 'IV', 'V', 'VI']
      };
      
      const dataset = await SyntheticBiomarkerTrainingService.generateSyntheticDataset(datasetSize, options);
      await SyntheticBiomarkerTrainingService.saveSyntheticDataset(dataset);
      
      console.log(`Generated ${datasetSize} ECG ML training records for global population`);
    } catch (error) {
      console.error('Failed to generate ECG ML dataset:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="border-purple-200 bg-purple-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-purple-600" />
          ECG ML Training Data Generation - Global Population
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="datasetSize">Dataset Size</Label>
          <Input
            id="datasetSize"
            type="number"
            value={datasetSize}
            onChange={(e) => setDatasetSize(parseInt(e.target.value) || 1000)}
            min={100}
            max={10000}
            step={100}
          />
        </div>
        
        <Button 
          onClick={handleGenerateDataset}
          disabled={isGenerating}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Zap className="h-4 w-4 mr-2 animate-spin" />
              Generating Global ECG Dataset...
            </>
          ) : (
            <>
              <Database className="h-4 w-4 mr-2" />
              Generate Global ECG Training Dataset
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default MLTrainingOrchestrator;
