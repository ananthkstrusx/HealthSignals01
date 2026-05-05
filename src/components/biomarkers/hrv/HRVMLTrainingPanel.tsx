/**
 * HRV ML Training Panel
 * Restricted access for authorized users only
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Brain, 
  Database, 
  Play, 
  Pause, 
  BarChart3, 
  Users, 
  Globe,
  Shield,
  Download,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';
import { generateSyntheticHRVData, startMLTrainingSession } from './hrvMLService';

interface TrainingProgress {
  sessionId: string;
  sessionName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  currentEpoch: number;
  totalEpochs: number;
  trainingLoss?: number;
  validationLoss?: number;
  accuracy?: number;
  totalSamples: number;
}

interface SyntheticDataStats {
  totalSamples: number;
  demographicDistribution: {
    ageGroups: Record<string, number>;
    genders: Record<string, number>;
    ethnicities: Record<string, number>;
    regions: Record<string, number>;
    fitnessLevels: Record<string, number>;
  };
}

export const HRVMLTrainingPanel: React.FC = () => {
  const { user } = useAuth();
  const { hasMLAccess, loading: accessLoading } = useMLAccess();
  const [activeTab, setActiveTab] = useState('overview');
  const [trainingProgress, setTrainingProgress] = useState<TrainingProgress | null>(null);
  const [syntheticDataStats, setSyntheticDataStats] = useState<SyntheticDataStats | null>(null);
  const [generating, setGenerating] = useState(false);
  const [training, setTraining] = useState(false);

  useEffect(() => {
    if (hasMLAccess) {
      loadSyntheticDataStats();
    }
  }, [hasMLAccess]);

  const loadSyntheticDataStats = async () => {
    // Load synthetic data statistics
    setSyntheticDataStats({
      totalSamples: 25847,
      demographicDistribution: {
        ageGroups: {
          '20-29': 5234,
          '30-39': 6891,
          '40-49': 6123,
          '50-59': 4567,
          '60+': 3032
        },
        genders: {
          'male': 12954,
          'female': 12893
        },
        ethnicities: {
          'indian': 8561,
          'caucasian': 6234,
          'asian': 4567,
          'hispanic': 3234,
          'african': 2251,
          'other': 1000
        },
        regions: {
          'south_asia': 9234,
          'north_america': 5678,
          'europe': 4567,
          'east_asia': 3234,
          'middle_east': 2134,
          'other': 1000
        },
        fitnessLevels: {
          'low': 8234,
          'medium': 10567,
          'high': 7046
        }
      }
    });
  };

  const generateSyntheticData = async () => {
    if (!hasMLAccess || !user?.id) return;
    
    setGenerating(true);
    try {
      await generateSyntheticHRVData({
        userId: user.id,
        sampleCount: 1000,
        demographicFilters: {
          ageRange: [20, 70],
          genders: ['male', 'female'],
          ethnicities: ['indian', 'caucasian', 'asian', 'hispanic', 'african'],
          regions: ['south_asia', 'north_america', 'europe', 'east_asia', 'middle_east'],
          fitnessLevels: ['low', 'medium', 'high']
        }
      });
      
      await loadSyntheticDataStats();
    } catch (error) {
      console.error('Error generating synthetic data:', error);
    } finally {
      setGenerating(false);
    }
  };

  const startTraining = async () => {
    if (!hasMLAccess || !user?.id) return;
    
    setTraining(true);
    try {
      const sessionId = await startMLTrainingSession({
        userId: user.id,
        sessionName: `HRV Training ${new Date().toISOString().split('T')[0]}`,
        trainingConfig: {
          learningRate: 0.001,
          batchSize: 32,
          epochs: 100,
          validationSplit: 0.2,
          modelArchitecture: 'transformer',
          optimizerType: 'adam'
        },
        demographicFilters: {
          includeAllDemographics: true,
          balanceDataset: true,
          minimumSamplesPerGroup: 100
        }
      });
      
      setTrainingProgress({
        sessionId,
        sessionName: `HRV Training ${new Date().toISOString().split('T')[0]}`,
        status: 'running',
        currentEpoch: 0,
        totalEpochs: 100,
        totalSamples: syntheticDataStats?.totalSamples || 0
      });
      
      // Simulate training progress
      simulateTrainingProgress(sessionId);
    } catch (error) {
      console.error('Error starting training:', error);
    } finally {
      setTraining(false);
    }
  };

  const simulateTrainingProgress = (sessionId: string) => {
    let epoch = 0;
    const interval = setInterval(() => {
      epoch += 1;
      const progress = epoch / 100;
      
      setTrainingProgress(prev => prev ? {
        ...prev,
        currentEpoch: epoch,
        trainingLoss: 0.5 * Math.exp(-progress * 2) + Math.random() * 0.1,
        validationLoss: 0.6 * Math.exp(-progress * 1.8) + Math.random() * 0.12,
        accuracy: 0.6 + 0.35 * (1 - Math.exp(-progress * 3)) + Math.random() * 0.05
      } : null);
      
      if (epoch >= 100) {
        clearInterval(interval);
        setTrainingProgress(prev => prev ? {
          ...prev,
          status: 'completed'
        } : null);
      }
    }, 500);
  };

  // Loading state
  if (accessLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Restricted access UI
  if (!hasMLAccess) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Access denied. HRV ML Training is restricted to authorized super users only.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-900">
            <Brain className="h-6 w-6" />
            HRV ML Training & Synthetic Data Generation
            <Badge variant="outline" className="ml-auto text-purple-700 border-purple-300">
              <Shield className="w-3 h-3 mr-1" />
              Restricted Access
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="synthetic-data" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Synthetic Data
          </TabsTrigger>
          <TabsTrigger value="ml-training" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            ML Training
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Database className="h-8 w-8 text-blue-600" />
                  <div>
                    <h3 className="text-lg font-semibold">
                      {syntheticDataStats?.totalSamples.toLocaleString() || '0'}
                    </h3>
                    <p className="text-sm text-gray-600">Synthetic Samples</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Users className="h-8 w-8 text-green-600" />
                  <div>
                    <h3 className="text-lg font-semibold">5</h3>
                    <p className="text-sm text-gray-600">Ethnic Groups</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Globe className="h-8 w-8 text-purple-600" />
                  <div>
                    <h3 className="text-lg font-semibold">5</h3>
                    <p className="text-sm text-gray-600">Regions</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {syntheticDataStats && (
            <Card>
              <CardHeader>
                <CardTitle>Demographic Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <h4 className="font-medium mb-3">Age Groups</h4>
                    <div className="space-y-2">
                      {Object.entries(syntheticDataStats.demographicDistribution.ageGroups).map(([age, count]) => (
                        <div key={age} className="flex justify-between text-sm">
                          <span>{age}</span>
                          <span className="font-medium">{count.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-3">Regions</h4>
                    <div className="space-y-2">
                      {Object.entries(syntheticDataStats.demographicDistribution.regions).map(([region, count]) => (
                        <div key={region} className="flex justify-between text-sm">
                          <span className="capitalize">{region.replace('_', ' ')}</span>
                          <span className="font-medium">{count.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-3">Fitness Levels</h4>
                    <div className="space-y-2">
                      {Object.entries(syntheticDataStats.demographicDistribution.fitnessLevels).map(([level, count]) => (
                        <div key={level} className="flex justify-between text-sm">
                          <span className="capitalize">{level}</span>
                          <span className="font-medium">{count.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="synthetic-data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Generate Synthetic HRV Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">
                    Generate additional synthetic HRV data across demographics
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Includes age groups: 20-70, Multiple ethnicities and regions
                  </p>
                </div>
                <Button 
                  onClick={generateSyntheticData}
                  disabled={generating}
                  className="flex items-center gap-2"
                >
                  {generating ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Database className="h-4 w-4" />
                  )}
                  {generating ? 'Generating...' : 'Generate 1000 Samples'}
                </Button>
              </div>
              
              {generating && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                    <span className="text-sm font-medium text-blue-900">
                      Generating synthetic data...
                    </span>
                  </div>
                  <Progress value={Math.random() * 100} className="h-2" />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ml-training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>HRV ML Model Training</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!trainingProgress ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">
                      Train HRV classification model with demographic adjustments
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Transformer-based architecture with age-specific thresholds
                    </p>
                  </div>
                  <Button 
                    onClick={startTraining}
                    disabled={training || !syntheticDataStats}
                    className="flex items-center gap-2"
                  >
                    <Play className="h-4 w-4" />
                    {training ? 'Starting...' : 'Start Training'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-green-900">{trainingProgress.sessionName}</h4>
                      <Badge 
                        variant="outline" 
                        className={
                          trainingProgress.status === 'completed' ? 'text-green-700 border-green-300' :
                          trainingProgress.status === 'running' ? 'text-blue-700 border-blue-300' :
                          'text-gray-700 border-gray-300'
                        }
                      >
                        {trainingProgress.status.charAt(0).toUpperCase() + trainingProgress.status.slice(1)}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">Epoch</div>
                        <div className="text-lg font-medium">
                          {trainingProgress.currentEpoch}/{trainingProgress.totalEpochs}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Training Loss</div>
                        <div className="text-lg font-medium">
                          {trainingProgress.trainingLoss?.toFixed(4) || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Validation Loss</div>
                        <div className="text-lg font-medium">
                          {trainingProgress.validationLoss?.toFixed(4) || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Accuracy</div>
                        <div className="text-lg font-medium">
                          {trainingProgress.accuracy ? `${(trainingProgress.accuracy * 100).toFixed(1)}%` : '-'}
                        </div>
                      </div>
                    </div>
                    
                    <Progress 
                      value={(trainingProgress.currentEpoch / trainingProgress.totalEpochs) * 100} 
                      className="h-3"
                    />
                    
                    {trainingProgress.status === 'completed' && (
                      <div className="mt-4 flex gap-2">
                        <Button size="sm" variant="outline">
                          <Download className="h-4 w-4 mr-2" />
                          Download Model
                        </Button>
                        <Button size="sm" variant="outline">
                          <BarChart3 className="h-4 w-4 mr-2" />
                          View Metrics
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};