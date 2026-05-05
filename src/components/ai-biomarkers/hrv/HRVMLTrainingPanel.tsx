import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Brain, Database, Settings, Play, Pause, BarChart3, Users, Globe, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';
import { supabase } from '@/integrations/supabase/client';

const HRVMLTrainingPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess, loading } = useMLAccess();
  const [trainingData, setTrainingData] = useState<any[]>([]);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [isTraining, setIsTraining] = useState(false);
  const [selectedModel, setSelectedModel] = useState('hrv-transformer-v1');
  const [batchSize, setBatchSize] = useState(32);
  const [learningRate, setLearningRate] = useState(0.001);
  const [epochs, setEpochs] = useState(100);

  const generateSyntheticTrainingData = async () => {
    if (!hasMLAccess || !user?.id) return;

    try {
      const syntheticData = [];
      const demographics = [
        { ageGroup: '18-25', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] },
        { ageGroup: '26-35', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] },
        { ageGroup: '36-45', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] },
        { ageGroup: '46-55', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] },
        { ageGroup: '56-65', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] },
        { ageGroup: '65+', ethnicities: ['Caucasian', 'Asian', 'Hispanic', 'African American'], regions: ['North America', 'Europe', 'Asia'] }
      ];

      for (const demo of demographics) {
        for (const ethnicity of demo.ethnicities) {
          for (const region of demo.regions) {
            for (const gender of ['Male', 'Female', 'Other']) {
              // Generate 50 samples per demographic combination
              for (let i = 0; i < 50; i++) {
                const ageMin = parseInt(demo.ageGroup.split('-')[0]);
                const ageMax = demo.ageGroup.includes('+') ? 80 : parseInt(demo.ageGroup.split('-')[1]);
                const age = ageMin + Math.random() * (ageMax - ageMin);
                
                // Age-adjusted HRV parameters
                const baseSDNN = Math.max(15, 60 - (age - 25) * 0.8 + (Math.random() - 0.5) * 20);
                const baseRMSSD = Math.max(10, 45 - (age - 25) * 0.6 + (Math.random() - 0.5) * 15);
                const basePNN50 = Math.max(2, 25 - (age - 25) * 0.4 + (Math.random() - 0.5) * 10);
                
                // Ethnic and regional variations
                const ethnicFactor = ethnicity === 'Asian' ? 1.1 : ethnicity === 'African American' ? 0.95 : 1.0;
                const regionalFactor = region === 'Asia' ? 1.05 : region === 'Europe' ? 1.02 : 1.0;
                
                const record = {
                  user_id: user.id,
                  age_group: demo.ageGroup,
                  age: Math.round(age),
                  gender,
                  ethnicity,
                  region,
                  
                  // Adjusted HRV metrics
                  sdnn: Math.round(baseSDNN * ethnicFactor * regionalFactor * 100) / 100,
                  rmssd: Math.round(baseRMSSD * ethnicFactor * regionalFactor * 100) / 100,
                  pnn50: Math.round(basePNN50 * ethnicFactor * regionalFactor * 100) / 100,
                  
                  // Frequency domain metrics
                  lf_power: Math.round(200 + Math.random() * 600),
                  hf_power: Math.round(150 + Math.random() * 400),
                  lf_hf_ratio: Math.round((2 + Math.random() * 2) * 100) / 100,
                  
                  // Synthetic R-R intervals (sample)
                  rr_intervals: Array.from({ length: 60 }, () => Math.round(800 + Math.random() * 400)),
                  
                  // Labels for supervised learning
                  hrv_category: baseSDNN > 40 ? 'normal' : baseSDNN > 25 ? 'borderline' : 'low',
                  autonomic_balance: baseRMSSD > 30 ? 'good' : baseRMSSD > 20 ? 'fair' : 'poor',
                  
                  // Additional features
                  stress_level: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
                  fitness_level: Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low',
                  
                  created_at: new Date().toISOString()
                };
                
                syntheticData.push(record);
              }
            }
          }
        }
      }

      // Batch insert to database
      const batchSize = 1000;
      for (let i = 0; i < syntheticData.length; i += batchSize) {
        const batch = syntheticData.slice(i, i + batchSize);
        const { error } = await supabase
          .from('hrv_ml_training_data')
          .insert(batch);
        
        if (error) throw error;
      }

      toast({
        title: "Success",
        description: `Generated ${syntheticData.length} synthetic HRV training samples`,
      });

      loadTrainingData();
    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        title: "Error",
        description: "Failed to generate synthetic training data",
        variant: "destructive"
      });
    }
  };

  const loadTrainingData = async () => {
    if (!hasMLAccess) return;

    try {
      const { data, error } = await supabase
        .from('hrv_ml_training_data')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw error;
      setTrainingData(data || []);
    } catch (error) {
      console.error('Error loading training data:', error);
    }
  };

  const startTraining = async () => {
    if (!hasMLAccess || trainingData.length === 0) return;

    setIsTraining(true);
    setTrainingProgress(0);

    // Simulate training progress
    const progressInterval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setIsTraining(false);
          toast({
            title: "Training Complete",
            description: `Model ${selectedModel} trained on ${trainingData.length} samples`,
          });
          return 100;
        }
        return prev + 2;
      });
    }, 500);
  };

  const getDatasetStatistics = () => {
    if (trainingData.length === 0) return null;

    const ageGroups = trainingData.reduce((acc: any, item) => {
      acc[item.age_group] = (acc[item.age_group] || 0) + 1;
      return acc;
    }, {});

    const ethnicities = trainingData.reduce((acc: any, item) => {
      acc[item.ethnicity] = (acc[item.ethnicity] || 0) + 1;
      return acc;
    }, {});

    const regions = trainingData.reduce((acc: any, item) => {
      acc[item.region] = (acc[item.region] || 0) + 1;
      return acc;
    }, {});

    return { ageGroups, ethnicities, regions };
  };

  useEffect(() => {
    if (hasMLAccess) {
      loadTrainingData();
    }
  }, [hasMLAccess]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p>Loading permissions...</p>
        </CardContent>
      </Card>
    );
  }

  if (!hasMLAccess) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-lg font-semibold mb-2">Access Restricted</h3>
          <p className="text-muted-foreground">
            ML Training requires ML Researcher privileges. Contact your administrator for access.
          </p>
        </CardContent>
      </Card>
    );
  }

  const stats = getDatasetStatistics();

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            HRV ML Training & Synthetic Data Generation
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Train machine learning models with synthetic HRV data across diverse demographics
          </p>
        </CardHeader>
      </Card>

      <Tabs defaultValue="synthetic" className="w-full">
        <TabsList className="grid grid-cols-2 gap-2 h-auto p-2">
          <TabsTrigger value="synthetic" className="flex items-center justify-center gap-2 px-3 py-3 text-sm">
            <Database className="h-4 w-4" />
            Synthetic Data
          </TabsTrigger>
          <TabsTrigger value="training" className="flex items-center justify-center gap-2 px-3 py-3 text-sm">
            <Brain className="h-4 w-4" />
            ML Training
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center justify-center gap-2 px-3 py-3 text-sm">
            <BarChart3 className="h-4 w-4" />
            Dataset Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="synthetic" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Generate Synthetic Training Data</CardTitle>
              <p className="text-sm text-muted-foreground">
                Create diverse HRV datasets across age groups, genders, ethnicities, and regions
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <Card>
                  <CardContent className="p-4">
                    <Users className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">6</div>
                    <div className="text-sm text-muted-foreground">Age Groups</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <Globe className="h-8 w-8 text-green-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">4</div>
                    <div className="text-sm text-muted-foreground">Ethnicities</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <Activity className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">3</div>
                    <div className="text-sm text-muted-foreground">Regions</div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-2">
                <Label>Demographics Coverage</Label>
                <div className="text-sm text-muted-foreground">
                  <p><strong>Age Groups:</strong> 18-25, 26-35, 36-45, 46-55, 56-65, 65+</p>
                  <p><strong>Ethnicities:</strong> Caucasian, Asian, Hispanic, African American</p>
                  <p><strong>Regions:</strong> North America, Europe, Asia</p>
                  <p><strong>Genders:</strong> Male, Female, Other</p>
                </div>
              </div>

              <Button 
                onClick={generateSyntheticTrainingData}
                className="w-full"
                size="lg"
              >
                <Database className="h-4 w-4 mr-2" />
                Generate Synthetic Dataset ({6 * 4 * 3 * 3 * 50} samples)
              </Button>

              {trainingData.length > 0 && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm">
                    <strong>Current Dataset:</strong> {trainingData.length} samples available for training
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="training" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>HRV Model Training Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="model">Model Architecture</Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hrv-transformer-v1">HRV Transformer v1</SelectItem>
                      <SelectItem value="hrv-lstm-v2">HRV LSTM v2</SelectItem>
                      <SelectItem value="hrv-cnn-ensemble">HRV CNN Ensemble</SelectItem>
                      <SelectItem value="hrv-multimodal">Multimodal HRV Net</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batch-size">Batch Size</Label>
                  <Input
                    id="batch-size"
                    type="number"
                    value={batchSize}
                    onChange={(e) => setBatchSize(parseInt(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="learning-rate">Learning Rate</Label>
                  <Input
                    id="learning-rate"
                    type="number"
                    step="0.0001"
                    value={learningRate}
                    onChange={(e) => setLearningRate(parseFloat(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="epochs">Epochs</Label>
                  <Input
                    id="epochs"
                    type="number"
                    value={epochs}
                    onChange={(e) => setEpochs(parseInt(e.target.value))}
                  />
                </div>
              </div>

              {trainingProgress > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Training Progress</span>
                    <span>{trainingProgress}%</span>
                  </div>
                  <Progress value={trainingProgress} className="h-2" />
                </div>
              )}

              <Button 
                onClick={startTraining}
                disabled={isTraining || trainingData.length === 0}
                className="w-full"
                size="lg"
              >
                {isTraining ? (
                  <>
                    <Pause className="h-4 w-4 mr-2" />
                    Training in Progress...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Start Training on {trainingData.length} samples
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4 mt-6">
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Age Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(stats.ageGroups).map(([age, count]) => (
                      <div key={age} className="flex justify-between items-center">
                        <span className="text-sm">{age}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Ethnicity Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(stats.ethnicities).map(([ethnicity, count]) => (
                      <div key={ethnicity} className="flex justify-between items-center">
                        <span className="text-sm">{ethnicity}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Region Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(stats.regions).map(([region, count]) => (
                      <div key={region} className="flex justify-between items-center">
                        <span className="text-sm">{region}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Dataset Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{trainingData.length}</div>
                  <div className="text-sm text-muted-foreground">Total Samples</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {new Set(trainingData.map(d => d.age_group)).size}
                  </div>
                  <div className="text-sm text-muted-foreground">Age Groups</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">
                    {new Set(trainingData.map(d => d.ethnicity)).size}
                  </div>
                  <div className="text-sm text-muted-foreground">Ethnicities</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {new Set(trainingData.map(d => d.region)).size}
                  </div>
                  <div className="text-sm text-muted-foreground">Regions</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HRVMLTrainingPanel;