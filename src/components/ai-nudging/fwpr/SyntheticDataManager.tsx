
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { Brain, Database, TrendingUp, Users, Globe, Activity } from 'lucide-react';
import { SyntheticDataGenerator } from '@/services/nudging/SyntheticDataGenerator';
import { FWPRPersistenceService } from '@/services/nudging/FWPRPersistenceService';

const SyntheticDataManager: React.FC = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [stats, setStats] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const generateSyntheticData = async (size: number = 1000) => {
    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      // Generate data in batches to show progress
      const batchSize = 100;
      const totalBatches = Math.ceil(size / batchSize);
      let allData: any[] = [];

      for (let i = 0; i < totalBatches; i++) {
        const currentBatchSize = Math.min(batchSize, size - i * batchSize);
        const batchData = SyntheticDataGenerator.generateSyntheticDataset(currentBatchSize);
        allData = [...allData, ...batchData];
        
        setGenerationProgress(((i + 1) / totalBatches) * 50); // First 50% for generation
        
        // Small delay to show progress
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Save to database
      toast({
        title: 'Data Generated',
        description: `Generated ${allData.length} synthetic training samples. Saving to database...`,
      });

      await FWPRPersistenceService.saveSyntheticTrainingData(allData);
      setGenerationProgress(100);

      toast({
        title: 'Success',
        description: `Successfully generated and saved ${allData.length} synthetic training samples`,
      });

      // Refresh stats
      loadStats();
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic training data',
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  };

  const loadStats = async () => {
    setIsLoadingStats(true);
    try {
      const trainingStats = await FWPRPersistenceService.getTrainingDataStats();
      setStats(trainingStats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  React.useEffect(() => {
    loadStats();
  }, []);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Synthetic Training Data Manager
          </CardTitle>
          <CardDescription>
            Generate synthetic data across demographics to train the FWPR ML models
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              onClick={() => generateSyntheticData(500)}
              disabled={isGenerating}
              className="h-16"
            >
              <Brain className="h-4 w-4 mr-2" />
              Generate 500 Samples
            </Button>
            <Button
              onClick={() => generateSyntheticData(1000)}
              disabled={isGenerating}
              className="h-16"
              variant="outline"
            >
              <Database className="h-4 w-4 mr-2" />
              Generate 1,000 Samples
            </Button>
            <Button
              onClick={() => generateSyntheticData(2000)}
              disabled={isGenerating}
              className="h-16"
              variant="secondary"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Generate 2,000 Samples
            </Button>
          </div>

          {isGenerating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Generating training data...</span>
                <span>{generationProgress.toFixed(0)}%</span>
              </div>
              <Progress value={generationProgress} />
            </div>
          )}
        </CardContent>
      </Card>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" />
                Age Group Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(stats.ageGroups || {}).map(([age, data]: [string, any]) => (
                <div key={age} className="flex justify-between items-center">
                  <span className="text-sm">{age}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{data.count}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {(data.avgSuccess * 100).toFixed(1)}% success
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4" />
                Gender Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(stats.genders || {}).map(([gender, data]: [string, any]) => (
                <div key={gender} className="flex justify-between items-center">
                  <span className="text-sm capitalize">{gender}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{data.count}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {(data.avgSuccess * 100).toFixed(1)}% success
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="h-4 w-4" />
                Regional Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(stats.regions || {}).map(([region, data]: [string, any]) => (
                <div key={region} className="flex justify-between items-center">
                  <span className="text-sm capitalize">{region.replace('_', ' ')}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{data.count}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {(data.avgSuccess * 100).toFixed(1)}% success
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Training Data Overview</CardTitle>
          <CardDescription>
            Synthetic data helps train ML models across diverse demographics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {stats?.totalSamples || 0}
              </div>
              <div className="text-sm text-muted-foreground">Total Samples</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {Object.keys(stats?.ageGroups || {}).length}
              </div>
              <div className="text-sm text-muted-foreground">Age Groups</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600">
                {Object.keys(stats?.regions || {}).length}
              </div>
              <div className="text-sm text-muted-foreground">Regions</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600">
                {Object.keys(stats?.genders || {}).length}
              </div>
              <div className="text-sm text-muted-foreground">Genders</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SyntheticDataManager;
