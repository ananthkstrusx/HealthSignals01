
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Brain, Database, Zap } from 'lucide-react';
import { SyntheticBiomarkerTrainingService, SyntheticDataOptions } from '@/services/syntheticBiomarkerTrainingService';

const SyntheticMLTrainingTab: React.FC = () => {
  const [datasetSize, setDatasetSize] = useState(1000);
  const [isGenerating, setIsGenerating] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [options, setOptions] = useState<SyntheticDataOptions>({
    includeVitals: true,
    includeBiomarkers: true,
    includeRiskScores: true,
    includeNcdConditions: true,
    includeEnhancedBiomarkers: true,
    datasetMultiplier: 2,
    fitzpatrickTypes: ['I', 'II', 'III', 'IV', 'V', 'VI']
  });

  const handleGenerateDataset = async () => {
    try {
      setIsGenerating(true);
      
      const dataset = await SyntheticBiomarkerTrainingService.generateSyntheticDataset(datasetSize, options);
      await SyntheticBiomarkerTrainingService.saveSyntheticDataset(dataset);
      
      // Refresh stats
      const newStats = await SyntheticBiomarkerTrainingService.getTrainingDataStats();
      setStats(newStats);
    } catch (error) {
      console.error('Failed to generate dataset:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const loadStats = async () => {
    const newStats = await SyntheticBiomarkerTrainingService.getTrainingDataStats();
    setStats(newStats);
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            Synthetic ML Training Data Generation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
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
          </div>

          <div className="space-y-2">
            <Label>Data Types</Label>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="vitals"
                  checked={options.includeVitals}
                  onCheckedChange={(checked) => 
                    setOptions(prev => ({ ...prev, includeVitals: !!checked }))
                  }
                />
                <Label htmlFor="vitals">Vitals</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="biomarkers"
                  checked={options.includeBiomarkers}
                  onCheckedChange={(checked) => 
                    setOptions(prev => ({ ...prev, includeBiomarkers: !!checked }))
                  }
                />
                <Label htmlFor="biomarkers">Biomarkers</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="riskScores"
                  checked={options.includeRiskScores}
                  onCheckedChange={(checked) => 
                    setOptions(prev => ({ ...prev, includeRiskScores: !!checked }))
                  }
                />
                 <Label htmlFor="riskScores">Risk Scores</Label>
               </div>
               <div className="flex items-center space-x-2">
                 <Checkbox
                   id="ncdConditions"
                   checked={options.includeNcdConditions}
                   onCheckedChange={(checked) => 
                     setOptions(prev => ({ ...prev, includeNcdConditions: !!checked }))
                   }
                 />
                 <Label htmlFor="ncdConditions">NCD Conditions (Diabetes, Anemia)</Label>
               </div>
               <div className="flex items-center space-x-2">
                 <Checkbox
                   id="enhancedBiomarkers"
                   checked={options.includeEnhancedBiomarkers}
                   onCheckedChange={(checked) => 
                     setOptions(prev => ({ ...prev, includeEnhancedBiomarkers: !!checked }))
                   }
                 />
                 <Label htmlFor="enhancedBiomarkers">Enhanced Biomarkers (HbA1c, Hemoglobin)</Label>
               </div>
             </div>
           </div>

           <div className="space-y-2">
             <Label htmlFor="multiplier">Dataset Multiplier (2x = 100% increase)</Label>
             <Input
               id="multiplier"
               type="number"
               value={options.datasetMultiplier || 2}
               onChange={(e) => setOptions(prev => ({ ...prev, datasetMultiplier: parseInt(e.target.value) || 2 }))}
               min={1}
               max={5}
               step={0.5}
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
                Generating Dataset...
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                Generate Training Dataset
              </>
            )}
          </Button>

          <Button 
            onClick={loadStats}
            variant="outline"
            className="w-full"
          >
            <Database className="h-4 w-4 mr-2" />
            Load Statistics
          </Button>

          {stats && (
            <div className="flex gap-2 flex-wrap">
              <Badge variant="outline">
                Synthetic: {stats.syntheticCount}
              </Badge>
              <Badge variant="outline">
                Validation: {stats.validationCount}
              </Badge>
              <Badge variant="default">
                Total: {stats.totalCount}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SyntheticMLTrainingTab;
