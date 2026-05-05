
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { Brain, Database, TrendingUp, Users, Globe } from 'lucide-react';
import { SyntheticLifestyleDataService } from '@/services/syntheticLifestyleDataService';
import { useAuth } from '@/contexts/AuthContext';

export const SyntheticLifestyleDataManager: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [dataCount, setDataCount] = useState(0);
  const [sampleCount, setSampleCount] = useState(1000);
  const [selectedEthnicities, setSelectedEthnicities] = useState<string[]>([
    'American', 'British', 'Singaporean', 'Malaysian', 'Indonesian', 'Chinese'
  ]);
  const [selectedFitzpatrickTypes, setSelectedFitzpatrickTypes] = useState<string[]>([
    'Type I', 'Type II', 'Type III', 'Type IV', 'Type V', 'Type VI'
  ]);
  const [ageRange, setAgeRange] = useState({ min: 18, max: 80 });

  const availableEthnicities = [
    'American', 'British', 'Singaporean', 'Malaysian', 'Indonesian', 'Chinese',
    'Indian', 'African', 'Hispanic', 'Caucasian', 'Asian', 'European',
    'Middle Eastern', 'Native American', 'Pacific Islander'
  ];

  const fitzpatrickTypes = ['Type I', 'Type II', 'Type III', 'Type IV', 'Type V', 'Type VI'];

  useEffect(() => {
    loadDataCount();
  }, []);

  const loadDataCount = async () => {
    if (!user?.id) return;
    try {
      const count = await SyntheticLifestyleDataService.getGeneratedDataCount(user.id);
      setDataCount(count);
    } catch (error) {
      console.error('Error loading data count:', error);
    }
  };

  const generateSyntheticData = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to generate synthetic data.",
        variant: "destructive"
      });
      return;
    }

    if (selectedEthnicities.length === 0 || selectedFitzpatrickTypes.length === 0) {
      toast({
        title: "Selection Required",
        description: "Please select at least one ethnicity and Fitzpatrick type.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      const batchSize = 100;
      const totalBatches = Math.ceil(sampleCount / batchSize);

      for (let i = 0; i < totalBatches; i++) {
        const currentBatchSize = Math.min(batchSize, sampleCount - (i * batchSize));
        
        await SyntheticLifestyleDataService.generateSyntheticLifestyleData(
          user.id,
          currentBatchSize,
          selectedEthnicities,
          selectedFitzpatrickTypes,
          ageRange
        );

        const progress = ((i + 1) / totalBatches) * 100;
        setGenerationProgress(progress);

        // Small delay to prevent overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      toast({
        title: "Data Generated Successfully",
        description: `Generated ${sampleCount} synthetic lifestyle samples with the selected demographics.`,
      });

      await loadDataCount();
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate synthetic lifestyle data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  };

  const clearSyntheticData = async () => {
    if (!user?.id) return;

    try {
      await SyntheticLifestyleDataService.deleteSyntheticData(user.id);
      toast({
        title: "Data Cleared",
        description: "All synthetic lifestyle data has been deleted.",
      });
      await loadDataCount();
    } catch (error) {
      console.error('Error clearing data:', error);
      toast({
        title: "Clear Failed",
        description: "Failed to clear synthetic data.",
        variant: "destructive"
      });
    }
  };

  const toggleEthnicity = (ethnicity: string) => {
    setSelectedEthnicities(prev => 
      prev.includes(ethnicity) 
        ? prev.filter(e => e !== ethnicity)
        : [...prev, ethnicity]
    );
  };

  const toggleFitzpatrickType = (type: string) => {
    setSelectedFitzpatrickTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Synthetic Lifestyle Training Data Manager
          </CardTitle>
          <CardDescription>
            Generate diverse synthetic lifestyle data for ML training with customizable demographics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Data Stats */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">Current Data</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{dataCount.toLocaleString()}</p>
            <p className="text-sm text-blue-700">synthetic lifestyle samples generated</p>
          </div>

          {/* Generation Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="sample-count">Sample Count</Label>
                <Input
                  id="sample-count"
                  type="number"
                  value={sampleCount}
                  onChange={(e) => setSampleCount(parseInt(e.target.value) || 1000)}
                  min={1}
                  max={10000}
                />
              </div>

              <div>
                <Label>Age Range</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Min age"
                    value={ageRange.min}
                    onChange={(e) => setAgeRange(prev => ({ ...prev, min: parseInt(e.target.value) || 18 }))}
                    min={18}
                    max={100}
                  />
                  <Input
                    type="number"
                    placeholder="Max age"
                    value={ageRange.max}
                    onChange={(e) => setAgeRange(prev => ({ ...prev, max: parseInt(e.target.value) || 80 }))}
                    min={18}
                    max={100}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Ethnicities ({selectedEthnicities.length} selected)
                </Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {availableEthnicities.map(ethnicity => (
                    <Badge
                      key={ethnicity}
                      variant={selectedEthnicities.includes(ethnicity) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleEthnicity(ethnicity)}
                    >
                      {ethnicity}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Fitzpatrick Types ({selectedFitzpatrickTypes.length} selected)
                </Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {fitzpatrickTypes.map(type => (
                    <Badge
                      key={type}
                      variant={selectedFitzpatrickTypes.includes(type) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleFitzpatrickType(type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Generation Progress */}
          {isGenerating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Generating synthetic lifestyle data...</span>
                <span>{generationProgress.toFixed(0)}%</span>
              </div>
              <Progress value={generationProgress} />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button
              onClick={generateSyntheticData}
              disabled={isGenerating}
              className="flex items-center gap-2"
            >
              <Brain className="h-4 w-4" />
              Generate Synthetic Data
            </Button>
            
            <Button
              onClick={clearSyntheticData}
              disabled={isGenerating || dataCount === 0}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Database className="h-4 w-4" />
              Clear All Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
