import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Database, Zap, Plus, Globe, Activity } from 'lucide-react';
import { SyntheticBiomarkerTrainingService, SyntheticDataOptions } from '@/services/syntheticBiomarkerTrainingService';
import { ComprehensiveSyntheticTrainingService } from '@/services/comprehensiveSyntheticTrainingService';
import { toast } from 'sonner';

interface BatchDatasetGeneratorProps {
  onStatsUpdate: () => void;
}

const BatchDatasetGenerator: React.FC<BatchDatasetGeneratorProps> = ({ onStatsUpdate }) => {
  const [batchCount, setBatchCount] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [useComprehensiveGenerator, setUseComprehensiveGenerator] = useState(true);
  const [options, setOptions] = useState<SyntheticDataOptions & any>({
    includeVitals: true,
    includeBiomarkers: true,
    includeRiskScores: true,
    includeChronicConditions: true,
    includeExtremeValues: true,
    extremeValuePercentage: 25,
    dataSourceMultiplier: 2,
    fitzpatrickTypes: ['I', 'II', 'III', 'IV', 'V', 'VI']
  });

  const standardBatchSize = 5000;
  const comprehensiveBatchSize = 8000; // 2x multiplier included
  const batchSize = useComprehensiveGenerator ? comprehensiveBatchSize : standardBatchSize;
  const totalRecords = batchCount * batchSize;

  const handleGenerateBatches = async () => {
    try {
      setIsGenerating(true);
      setProgress(0);
      
      if (useComprehensiveGenerator) {
        // Use comprehensive generator with doubled data sources
        console.log('🌍 Generating comprehensive dataset with global demographics...');
        
        const totalSamples = batchCount * comprehensiveBatchSize;
        const dataset = await ComprehensiveSyntheticTrainingService.generateComprehensiveDataset(
          totalSamples,
          options
        );
        
        setProgress(50);
        
        await ComprehensiveSyntheticTrainingService.saveComprehensiveDataset(dataset);
        setProgress(100);
        
        toast.success(`🎉 Generated ${dataset.length} comprehensive samples with global demographics and extreme conditions!`);
      } else {
        // Use standard generator
        for (let i = 0; i < batchCount; i++) {
          console.log(`Generating standard batch ${i + 1} of ${batchCount}...`);
          
          const dataset = await SyntheticBiomarkerTrainingService.generateSyntheticDataset(standardBatchSize, options);
          await SyntheticBiomarkerTrainingService.saveSyntheticDataset(dataset);
          
          setProgress(((i + 1) / batchCount) * 100);
        }
        
        toast.success(`Generated ${totalRecords} standard synthetic samples!`);
      }
      
      onStatsUpdate();
    } catch (error) {
      console.error('Failed to generate batch datasets:', error);
      toast.error('Failed to generate synthetic data');
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {useComprehensiveGenerator ? (
            <Globe className="h-5 w-5 text-green-600" />
          ) : (
            <Plus className="h-5 w-5 text-green-600" />
          )}
          {useComprehensiveGenerator ? 'Comprehensive Global Dataset Generation' : 'Standard Batch Dataset Generation'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="batchCount">Number of Batches</Label>
            <Input
              id="batchCount"
              type="number"
              value={batchCount}
              onChange={(e) => setBatchCount(parseInt(e.target.value) || 1)}
              min={1}
              max={10}
              step={1}
              disabled={isGenerating}
            />
            <p className="text-sm text-muted-foreground mt-1">
              Each batch: {batchSize.toLocaleString()} records
              {useComprehensiveGenerator && ' (2x data sources)'}
            </p>
          </div>
          <div className="flex flex-col justify-center">
            <div className="text-center space-y-2">
              <Badge variant="outline" className="text-lg px-4 py-2">
                Total: {totalRecords.toLocaleString()} records
              </Badge>
              <div className="flex items-center justify-center space-x-2">
                <Checkbox
                  id="useComprehensive"
                  checked={useComprehensiveGenerator}
                  onCheckedChange={(checked) => setUseComprehensiveGenerator(checked as boolean)}
                  disabled={isGenerating}
                />
                <Label htmlFor="useComprehensive" className="text-sm">
                  Comprehensive Generator
                </Label>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Data Types</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="vitals-batch"
                checked={options.includeVitals}
                onCheckedChange={(checked) => 
                  setOptions(prev => ({ ...prev, includeVitals: !!checked }))
                }
                disabled={isGenerating}
              />
              <Label htmlFor="vitals-batch">Vitals</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="biomarkers-batch"
                checked={options.includeBiomarkers}
                onCheckedChange={(checked) => 
                  setOptions(prev => ({ ...prev, includeBiomarkers: !!checked }))
                }
                disabled={isGenerating}
              />
              <Label htmlFor="biomarkers-batch">Biomarkers</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="riskScores-batch"
                checked={options.includeRiskScores}
                onCheckedChange={(checked) => 
                  setOptions(prev => ({ ...prev, includeRiskScores: !!checked }))
                }
                disabled={isGenerating}
              />
              <Label htmlFor="riskScores-batch">Risk Scores</Label>
            </div>
            
            {useComprehensiveGenerator && (
              <>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="chronicConditions-batch"
                    checked={options.includeChronicConditions}
                    onCheckedChange={(checked) => 
                      setOptions(prev => ({ ...prev, includeChronicConditions: !!checked }))
                    }
                    disabled={isGenerating}
                  />
                  <Label htmlFor="chronicConditions-batch">Chronic Conditions</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="extremeValues-batch"
                    checked={options.includeExtremeValues}
                    onCheckedChange={(checked) => 
                      setOptions(prev => ({ ...prev, includeExtremeValues: !!checked }))
                    }
                    disabled={isGenerating}
                  />
                  <Label htmlFor="extremeValues-batch">Extreme Values</Label>
                </div>
              </>
            )}
          </div>
        </div>

        {useComprehensiveGenerator && options.includeExtremeValues && (
          <div className="space-y-2">
            <Label htmlFor="extremePercentage">Extreme Cases Percentage</Label>
            <Input
              id="extremePercentage"
              type="number"
              min="5"
              max="50"
              value={options.extremeValuePercentage}
              onChange={(e) => 
                setOptions(prev => ({ 
                  ...prev, 
                  extremeValuePercentage: parseInt(e.target.value) || 25 
                }))
              }
              disabled={isGenerating}
            />
            <p className="text-sm text-muted-foreground">
              Percentage of samples with extreme biomarker values (HbA1c 8.5-12%, Hemoglobin 3-8 g/dL)
            </p>
          </div>
        )}

        {useComprehensiveGenerator && (
          <div className="p-3 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border">
            <h4 className="font-medium text-sm mb-2 flex items-center gap-1">
              <Activity className="h-4 w-4" />
              Comprehensive Features Included:
            </h4>
            <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
              <div>
                <strong>Demographics:</strong>
                <ul className="ml-2">
                  <li>• 17+ Global ethnicities</li>
                  <li>• All Fitzpatrick types (I-VI)</li>
                  <li>• All age groups (18-95+)</li>
                  <li>• All genders incl. non-binary</li>
                </ul>
              </div>
              <div>
                <strong>Medical Conditions:</strong>
                <ul className="ml-2">
                  <li>• 23+ Chronic conditions</li>
                  <li>• 14+ Extreme conditions</li>
                  <li>• Severe anemia (Hb 3-8)</li>
                  <li>• Uncontrolled diabetes (HbA1c 8.5-12)</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>
                {useComprehensiveGenerator 
                  ? 'Generating comprehensive dataset with global demographics...'
                  : 'Generating standard batches...'
                }
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}
        
        <Button 
          onClick={handleGenerateBatches}
          disabled={isGenerating}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <Zap className="h-4 w-4 mr-2 animate-spin" />
              Generating {useComprehensiveGenerator ? 'Comprehensive' : 'Standard'} Dataset...
            </>
          ) : (
            <>
              {useComprehensiveGenerator ? (
                <Globe className="h-4 w-4 mr-2" />
              ) : (
                <Database className="h-4 w-4 mr-2" />
              )}
              Generate {totalRecords.toLocaleString()} Records
              {useComprehensiveGenerator && ' (Global Demographics + Extreme Cases + 2x Data Sources)'}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default BatchDatasetGenerator;