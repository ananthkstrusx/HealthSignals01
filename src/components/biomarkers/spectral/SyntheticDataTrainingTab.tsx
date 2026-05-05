import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Brain, Database, TrendingUp, Activity, FileText, Download } from 'lucide-react';

interface SyntheticDataset {
  id: string;
  name: string;
  samples: number;
  biomarkers: string[];
  accuracy: number;
  status: 'training' | 'completed' | 'ready';
}

export const SyntheticDataTrainingTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [datasets, setDatasets] = useState<SyntheticDataset[]>([
    {
      id: '1',
      name: 'Cardiovascular Dataset',
      samples: 10000,
      biomarkers: ['Heart Rate', 'Blood Pressure', 'HRV'],
      accuracy: 94.2,
      status: 'completed'
    },
    {
      id: '2',
      name: 'Metabolic Dataset',
      samples: 8500,
      biomarkers: ['HbA1c', 'Glucose', 'Cholesterol'],
      accuracy: 91.8,
      status: 'completed'
    },
    {
      id: '3',
      name: 'Respiratory Dataset',
      samples: 6200,
      biomarkers: ['SpO2', 'Respiration Rate'],
      accuracy: 96.1,
      status: 'completed'
    }
  ]);

  const generateSyntheticData = async (datasetType: string) => {
    setIsGenerating(true);
    setGenerationProgress(0);

    // Simulate data generation process
    const interval = setInterval(() => {
      setGenerationProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsGenerating(false);
          toast({
            title: "Dataset Generated",
            description: `${datasetType} synthetic dataset with 5000 samples created successfully`
          });
          return 100;
        }
        return prev + 10;
      });
    }, 300);

    try {
      // In a real implementation, this would generate actual synthetic data
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Add new dataset to the list
      const newDataset: SyntheticDataset = {
        id: Date.now().toString(),
        name: `${datasetType} Dataset`,
        samples: 5000,
        biomarkers: getDatasetBiomarkers(datasetType),
        accuracy: 85 + Math.random() * 10,
        status: 'completed'
      };
      
      setDatasets(prev => [...prev, newDataset]);
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate synthetic dataset",
        variant: "destructive"
      });
    }
  };

  const getDatasetBiomarkers = (type: string): string[] => {
    switch (type) {
      case 'Cardiovascular':
        return ['Heart Rate', 'Blood Pressure', 'HRV', 'Pulse Variability'];
      case 'Metabolic':
        return ['HbA1c', 'Glucose', 'Cholesterol', 'Bilirubin'];
      case 'Respiratory':
        return ['SpO2', 'Respiration Rate', 'Oxygen Variability'];
      case 'Hematological':
        return ['Hemoglobin', 'Hematocrit', 'RBC Count'];
      default:
        return ['Mixed Biomarkers'];
    }
  };

  const trainModel = async (datasetId: string) => {
    const dataset = datasets.find(d => d.id === datasetId);
    if (!dataset) return;

    toast({
      title: "Training Started",
      description: `Starting ML model training with ${dataset.name}`
    });

    // Update dataset status
    setDatasets(prev => prev.map(d => 
      d.id === datasetId ? { ...d, status: 'training' as const } : d
    ));

    // Simulate training process
    setTimeout(() => {
      setDatasets(prev => prev.map(d => 
        d.id === datasetId ? { 
          ...d, 
          status: 'completed' as const,
          accuracy: Math.min(98, d.accuracy + Math.random() * 5)
        } : d
      ));
      
      toast({
        title: "Training Complete",
        description: `Model training completed with improved accuracy`
      });
    }, 5000);
  };

  const exportDataset = async (datasetId: string) => {
    const dataset = datasets.find(d => d.id === datasetId);
    if (!dataset) return;

    toast({
      title: "Export Started",
      description: `Exporting ${dataset.name} for external use`
    });

    // Simulate export process
    setTimeout(() => {
      toast({
        title: "Export Complete",
        description: `${dataset.name} has been exported successfully`
      });
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Synthetic Data Training Center
          </CardTitle>
          <p className="text-sm text-gray-600">
            Generate synthetic datasets for ML training while keeping real patient data separate
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Data Generation Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {['Cardiovascular', 'Metabolic', 'Respiratory', 'Hematological'].map((type) => (
              <Card key={type} className="border-2 border-dashed border-gray-200 hover:border-blue-300 transition-colors">
                <CardContent className="p-4 text-center">
                  <Database className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                  <h3 className="font-semibold mb-2">{type}</h3>
                  <p className="text-xs text-gray-600 mb-3">
                    {getDatasetBiomarkers(type).join(', ')}
                  </p>
                  <Button 
                    onClick={() => generateSyntheticData(type)}
                    disabled={isGenerating}
                    size="sm"
                    className="w-full"
                  >
                    Generate 5K Samples
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Generation Progress */}
          {isGenerating && (
            <Card>
              <CardContent className="p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">Generating Synthetic Data...</span>
                  <span className="text-sm text-gray-600">{generationProgress}%</span>
                </div>
                <Progress value={generationProgress} className="h-2" />
              </CardContent>
            </Card>
          )}

          {/* Existing Datasets */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Available Datasets
            </h3>
            
            <div className="grid gap-4">
              {datasets.map((dataset) => (
                <Card key={dataset.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-semibold">{dataset.name}</h4>
                          <Badge variant={
                            dataset.status === 'completed' ? 'default' :
                            dataset.status === 'training' ? 'secondary' : 'outline'
                          }>
                            {dataset.status}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Samples: </span>
                            <span className="font-medium">{dataset.samples.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Accuracy: </span>
                            <span className="font-medium text-green-600">{dataset.accuracy.toFixed(1)}%</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Biomarkers: </span>
                            <span className="font-medium">{dataset.biomarkers.length}</span>
                          </div>
                        </div>
                        
                        <div className="mt-2">
                          <p className="text-xs text-gray-600">
                            {dataset.biomarkers.join(', ')}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 ml-4">
                        {dataset.status === 'completed' && (
                          <>
                            <Button
                              onClick={() => trainModel(dataset.id)}
                              size="sm"
                              variant="outline"
                              className="flex items-center gap-1"
                            >
                              <TrendingUp className="w-3 h-3" />
                              Retrain
                            </Button>
                            <Button
                              onClick={() => exportDataset(dataset.id)}
                              size="sm"
                              variant="outline"
                              className="flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              Export
                            </Button>
                          </>
                        )}
                        
                        {dataset.status === 'training' && (
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Activity className="w-4 h-4 animate-spin" />
                            Training...
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Training Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Training Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {datasets.reduce((sum, d) => sum + d.samples, 0).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total Samples</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {datasets.length}
                  </div>
                  <div className="text-sm text-gray-600">Active Datasets</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">
                    {(datasets.reduce((sum, d) => sum + d.accuracy, 0) / datasets.length).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Avg Accuracy</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {new Set(datasets.flatMap(d => d.biomarkers)).size}
                  </div>
                  <div className="text-sm text-gray-600">Unique Biomarkers</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};
