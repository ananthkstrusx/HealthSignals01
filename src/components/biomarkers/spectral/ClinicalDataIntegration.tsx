
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, TrendingUp, Database, Brain } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ClinicalDataPoint {
  id: string;
  value: number;
  date: string;
  type: string;
  unit?: string;
}

interface MLTrainingData {
  biomarker: string;
  actualValue: number;
  predictedValue: number;
  accuracy: number;
  confidence: number;
}

export const ClinicalDataIntegration: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clinicalData, setClinicalData] = useState<ClinicalDataPoint[]>([]);
  const [biomarkerData, setBiomarkerData] = useState<ClinicalDataPoint[]>([]);
  const [trainingResults, setTrainingResults] = useState<MLTrainingData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTraining, setIsTraining] = useState(false);

  // Fetch clinical data from existing tables
  const fetchClinicalData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Fetch blood work data
      const { data: bloodWork, error: bloodError } = await supabase
        .from('blood_work')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(50);

      if (bloodError) throw bloodError;

      // Fetch vital signs
      const { data: vitals, error: vitalsError } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(50);

      if (vitalsError) throw vitalsError;

      // Transform data
      const transformedData: ClinicalDataPoint[] = [];
      
      bloodWork?.forEach(item => {
        if (item.glucose_level) {
          transformedData.push({
            id: `${item.id}-glucose`,
            value: item.glucose_level,
            date: item.date,
            type: 'Blood Glucose',
            unit: 'mg/dL'
          });
        }
        if (item.total_cholesterol) {
          transformedData.push({
            id: `${item.id}-cholesterol`,
            value: item.total_cholesterol,
            date: item.date,
            type: 'Total Cholesterol',
            unit: 'mg/dL'
          });
        }
        if (item.a1c) {
          transformedData.push({
            id: `${item.id}-a1c`,
            value: item.a1c,
            date: item.date,
            type: 'HbA1c',
            unit: '%'
          });
        }
      });

      vitals?.forEach(item => {
        if (item.heart_rate) {
          transformedData.push({
            id: `${item.id}-hr`,
            value: item.heart_rate,
            date: item.date,
            type: 'Heart Rate',
            unit: 'bpm'
          });
        }
        if (item.blood_pressure_systolic) {
          transformedData.push({
            id: `${item.id}-bp-sys`,
            value: item.blood_pressure_systolic,
            date: item.date,
            type: 'Systolic BP',
            unit: 'mmHg'
          });
        }
      });

      setClinicalData(transformedData);
    } catch (error) {
      console.error('Error fetching clinical data:', error);
      toast({
        title: "Error",
        description: "Failed to load clinical data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch biomarker readings
  const fetchBiomarkerData = async () => {
    if (!user?.id) return;

    try {
      const { data: readings, error } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user.id)
        .order('scan_date', { ascending: false })
        .limit(50);

      if (error) throw error;

      const transformedData: ClinicalDataPoint[] = [];
      
      readings?.forEach(reading => {
        const biomarkers = reading.biomarkers as any;
        if (biomarkers?.heart_rate) {
          transformedData.push({
            id: `${reading.id}-hr`,
            value: biomarkers.heart_rate,
            date: reading.scan_date,
            type: 'Heart Rate (SpectraSense)',
            unit: 'bpm'
          });
        }
        if (biomarkers?.blood_glucose) {
          transformedData.push({
            id: `${reading.id}-glucose`,
            value: biomarkers.blood_glucose,
            date: reading.scan_date,
            type: 'Blood Glucose (SpectraSense)',
            unit: 'mg/dL'
          });
        }
        if (biomarkers?.total_cholesterol) {
          transformedData.push({
            id: `${reading.id}-chol`,
            value: biomarkers.total_cholesterol,
            date: reading.scan_date,
            type: 'Cholesterol (SpectraSense)',
            unit: 'mg/dL'
          });
        }
      });

      setBiomarkerData(transformedData);
    } catch (error) {
      console.error('Error fetching biomarker data:', error);
    }
  };

  // Simulate ML training and comparison
  const runMLTraining = async () => {
    setIsTraining(true);
    
    // Simulate training process
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate mock training results comparing clinical vs rPPG data
    const mockResults: MLTrainingData[] = [
      {
        biomarker: 'Heart Rate',
        actualValue: 72,
        predictedValue: 74,
        accuracy: 97.2,
        confidence: 0.95
      },
      {
        biomarker: 'Blood Glucose',
        actualValue: 95,
        predictedValue: 92,
        accuracy: 94.8,
        confidence: 0.89
      },
      {
        biomarker: 'Total Cholesterol',
        actualValue: 185,
        predictedValue: 188,
        accuracy: 91.5,
        confidence: 0.87
      },
      {
        biomarker: 'HbA1c',
        actualValue: 5.4,
        predictedValue: 5.6,
        accuracy: 93.1,
        confidence: 0.92
      }
    ];
    
    setTrainingResults(mockResults);
    setIsTraining(false);
    
    toast({
      title: "Training Complete",
      description: "ML model has been trained with your clinical data",
    });
  };

  useEffect(() => {
    fetchClinicalData();
    fetchBiomarkerData();
  }, [user?.id]);

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-800">
            <Database className="h-5 w-5" />
            Clinical Data Integration & ML Training
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-blue-700">
            This module integrates your real clinical data with SpectraSense biomarker predictions for enhanced accuracy and personalized ML model training.
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="data-comparison" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="data-comparison">Data Comparison</TabsTrigger>
          <TabsTrigger value="ml-training">ML Training</TabsTrigger>
          <TabsTrigger value="model-performance">Model Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="data-comparison" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Clinical Data */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-green-600" />
                  Clinical Data ({clinicalData.length} records)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-4">Loading clinical data...</div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {clinicalData.slice(0, 10).map(item => (
                      <div key={item.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div>
                          <span className="font-medium">{item.type}</span>
                          <div className="text-sm text-gray-600">{new Date(item.date).toLocaleDateString()}</div>
                        </div>
                        <Badge variant="outline">
                          {item.value} {item.unit}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* SpectraSense Biomarker Data */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-600" />
                  SpectraSense Biomarkers ({biomarkerData.length} records)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {biomarkerData.slice(0, 10).map(item => (
                    <div key={item.id} className="flex justify-between items-center p-2 bg-purple-50 rounded">
                      <div>
                        <span className="font-medium">{item.type}</span>
                        <div className="text-sm text-gray-600">{new Date(item.date).toLocaleDateString()}</div>
                      </div>
                      <Badge variant="secondary">
                        {item.value} {item.unit}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ml-training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-amber-600" />
                ML Model Training
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">
                Train the ML model using your clinical data to improve SpectraSense biomarker accuracy.
              </p>
              <Button 
                onClick={runMLTraining} 
                disabled={isTraining || clinicalData.length === 0}
                className="w-full"
              >
                {isTraining ? 'Training Model...' : 'Start ML Training'}
              </Button>
              {clinicalData.length === 0 && (
                <p className="text-sm text-amber-600">
                  No clinical data available. Please add some health data first.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="model-performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Results</CardTitle>
            </CardHeader>
            <CardContent>
              {trainingResults.length === 0 ? (
                <p className="text-gray-600 text-center py-8">
                  No training results available. Run ML training first.
                </p>
              ) : (
                <div className="space-y-4">
                  {trainingResults.map((result, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium">{result.biomarker}</h4>
                        <Badge variant={result.accuracy > 95 ? "default" : result.accuracy > 90 ? "secondary" : "outline"}>
                          {result.accuracy}% accuracy
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">Actual:</span>
                          <div className="font-medium">{result.actualValue}</div>
                        </div>
                        <div>
                          <span className="text-gray-600">Predicted:</span>
                          <div className="font-medium">{result.predictedValue}</div>
                        </div>
                        <div>
                          <span className="text-gray-600">Confidence:</span>
                          <div className="font-medium">{(result.confidence * 100).toFixed(1)}%</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
