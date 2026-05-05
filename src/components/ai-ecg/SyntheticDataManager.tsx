import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { Database, Brain, TrendingUp, Activity, Zap, FileText } from 'lucide-react';
import { SyntheticEcgDataService } from '@/services/syntheticEcgDataService';

const SyntheticDataManager: React.FC = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [stats, setStats] = useState<any>(null);

  const generateSyntheticData = async (promptType: string, size: number = 100) => {
    setIsGenerating(true);
    setGenerationProgress(0);

    try {
      // Simulate progress
      const interval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await SyntheticEcgDataService.generateFromPrompt(promptType, size);
      
      clearInterval(interval);
      setGenerationProgress(100);

      toast({
        title: 'Synthetic Data Generated',
        description: `Generated ${size} synthetic ECG samples for ${promptType}`,
      });

      // Update stats
      setStats(result.metadata);
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic ECG data',
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
    }
  };

  const generationOptions = [
    {
      type: 'batch_12_lead',
      title: 'Batch 12-Lead ECG',
      description: 'Generate realistic 12-lead ECG signals at 500 Hz',
      icon: Activity,
      color: 'bg-blue-500'
    },
    {
      type: 'single_lead_wearable',
      title: 'Single-Lead Wearable',
      description: 'Simulate wearable ECG with noise profiles',
      icon: Zap,
      color: 'bg-green-500'
    },
    {
      type: 'mcsharry_model',
      title: 'McSharry Model',
      description: 'Create ECG using McSharry mathematical model',
      icon: TrendingUp,
      color: 'bg-purple-500'
    },
    {
      type: 'gan_arrhythmia',
      title: 'GAN Arrhythmia',
      description: 'Generate labeled arrhythmic beats using GAN',
      icon: Brain,
      color: 'bg-red-500'
    }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Synthetic ECG Data Manager
          </CardTitle>
          <CardDescription>
            Generate synthetic ECG data for ML training while keeping it separate from real patient data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {generationOptions.map((option) => (
              <Card key={option.type} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2 rounded-full ${option.color}`}>
                      <option.icon className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{option.title}</h3>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => generateSyntheticData(option.type, 100)}
                    disabled={isGenerating}
                    className="w-full"
                    size="sm"
                  >
                    Generate 100 Samples
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {isGenerating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Generating synthetic ECG data...</span>
                <span>{generationProgress.toFixed(0)}%</span>
              </div>
              <Progress value={generationProgress} />
            </div>
          )}
        </CardContent>
      </Card>

      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Generation Statistics
            </CardTitle>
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
                  {stats?.leadTypes || 0}
                </div>
                <div className="text-sm text-muted-foreground">Lead Types</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {stats?.noiseProfiles || 0}
                </div>
                <div className="text-sm text-muted-foreground">Noise Profiles</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {stats?.arrhythmiaTypes || 0}
                </div>
                <div className="text-sm text-muted-foreground">Arrhythmia Types</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Data Separation Notice</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <p className="text-sm text-yellow-800">
              <strong>Important:</strong> All synthetic ECG data is automatically tagged and stored separately 
              from real patient data. This ensures regulatory compliance and prevents contamination of 
              clinical datasets.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SyntheticDataManager;
