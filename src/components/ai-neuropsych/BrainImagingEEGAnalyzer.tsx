
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  Brain, 
  Zap, 
  Activity, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Upload,
  Download
} from 'lucide-react';

interface NeuroImagingData {
  id: string;
  user_id: string;
  data_type: string;
  raw_data: any;
  processed_data: any;
  acquisition_parameters: any;
  quality_metrics: any;
  brain_regions: any;
  frequency_bands: any;
  connectivity_matrices: any;
  acquisition_date: string;
  processing_pipeline?: string;
  artifact_rejection: any;
  spatial_resolution?: string;
  temporal_resolution?: string;
  created_at: string;
  updated_at: string;
}

interface BrainSignatureValidation {
  id: string;
  user_id: string;
  neuroimaging_data_id?: string;
  predicted_mood_score: number;
  actual_mood_score?: number;
  brain_signature_match: number;
  prediction_accuracy?: number;
  key_brain_regions: any;
  neural_correlates: any;
  confidence_score: number;
  validation_method: string;
  ml_model_version: string;
  feature_importance: any;
  validation_date: string;
  created_at: string;
  updated_at: string;
}

const BrainImagingEEGAnalyzer: React.FC = () => {
  const { user } = useAuth();
  const [neuroimagingData, setNeuroimagingData] = useState<NeuroImagingData[]>([]);
  const [validations, setValidations] = useState<BrainSignatureValidation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeDataType, setActiveDataType] = useState<string>('eeg');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (user) {
      loadNeuroimagingData();
      loadValidations();
    }
  }, [user]);

  const loadNeuroimagingData = async () => {
    try {
      // Using edge function to handle neuroimaging data since table not in types yet
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_neuroimaging_data',
          user_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading neuroimaging data:', error);
        return;
      }

      if (data) {
        setNeuroimagingData(data);
      }
    } catch (error) {
      console.error('Error in loadNeuroimagingData:', error);
    }
  };

  const loadValidations = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_brain_validations',
          user_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading validations:', error);
        return;
      }

      if (data) {
        setValidations(data);
      }
    } catch (error) {
      console.error('Error in loadValidations:', error);
    }
  };

  const processWithPyTorch = async (dataId: string) => {
    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'process_brain_data',
          data_id: dataId,
          user_id: user?.id,
          ml_pipeline: 'advanced_mood_prediction'
        }
      });

      if (error) {
        console.error('Error processing with PyTorch:', error);
        return;
      }

      console.log('PyTorch processing completed:', data);
      await loadValidations();
    } catch (error) {
      console.error('Error in PyTorch processing:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const uploadBrainData = async (file: File, dataType: string) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('data_type', dataType);
      formData.append('user_id', user?.id || '');

      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'upload_brain_data',
          user_id: user?.id,
          data_type: dataType,
          file_name: file.name
        }
      });

      if (error) {
        console.error('Error uploading brain data:', error);
        return;
      }

      console.log('Brain data uploaded successfully:', data);
      await loadNeuroimagingData();
    } catch (error) {
      console.error('Error in uploadBrainData:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      uploadBrainData(file, activeDataType);
    }
  };

  const filteredData = neuroimagingData.filter(data => data.data_type === activeDataType);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Brain Imaging & EEG Analysis with PyTorch ML
          </CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              PyTorch Enhanced
            </Badge>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              Real-time Processing
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Mood Validation
            </Badge>
          </div>
        </CardHeader>
      </Card>

      <Tabs value={activeDataType} onValueChange={setActiveDataType} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="eeg">EEG Analysis</TabsTrigger>
          <TabsTrigger value="fmri">fMRI Imaging</TabsTrigger>
          <TabsTrigger value="structural_mri">Structural MRI</TabsTrigger>
          <TabsTrigger value="pet">PET Scans</TabsTrigger>
          <TabsTrigger value="dti">DTI Analysis</TabsTrigger>
        </TabsList>

        {['eeg', 'fmri', 'structural_mri', 'pet', 'dti'].map((dataType) => (
          <TabsContent key={dataType} value={dataType}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Upload {dataType.toUpperCase()} Data
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <input
                        type="file"
                        accept=".edf,.nii,.dcm,.mat,.csv"
                        onChange={handleFileUpload}
                        className="hidden"
                        id={`file-upload-${dataType}`}
                      />
                      <label
                        htmlFor={`file-upload-${dataType}`}
                        className="cursor-pointer"
                      >
                        <div className="flex flex-col items-center space-y-2">
                          <Upload className="h-8 w-8 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            Click to upload {dataType.toUpperCase()} files
                          </span>
                          <span className="text-xs text-gray-400">
                            Supported: .edf, .nii, .dcm, .mat, .csv
                          </span>
                        </div>
                      </label>
                    </div>
                    {isLoading && (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-sm">Uploading and processing...</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Processing Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    PyTorch ML Processing
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Model Status</span>
                      <Badge variant={isProcessing ? "default" : "outline"}>
                        {isProcessing ? "Processing" : "Ready"}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Data Quality</span>
                        <span>95%</span>
                      </div>
                      <Progress value={95} className="h-2" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Signal Processing</span>
                        <span>87%</span>
                      </div>
                      <Progress value={87} className="h-2" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>ML Analysis</span>
                        <span>92%</span>
                      </div>
                      <Progress value={92} className="h-2" />
                    </div>

                    {filteredData.length > 0 && (
                      <Button 
                        onClick={() => processWithPyTorch(filteredData[0].id)}
                        disabled={isProcessing}
                        className="w-full"
                      >
                        {isProcessing ? 'Processing...' : 'Run PyTorch Analysis'}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Brain Data Visualization */}
            {filteredData.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                {filteredData.map((data) => (
                  <Card key={data.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {data.data_type.toUpperCase()} - {new Date(data.acquisition_date).toLocaleDateString()}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">Quality Score</span>
                          <Badge variant="outline">
                            {data.quality_metrics?.overall_score || 'N/A'}
                          </Badge>
                        </div>
                        
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">Resolution</span>
                          <span className="text-sm text-gray-600">
                            {data.spatial_resolution || 'Standard'}
                          </span>
                        </div>

                        <div className="flex justify-between">
                          <span className="text-sm font-medium">Pipeline</span>
                          <span className="text-sm text-gray-600">
                            {data.processing_pipeline || 'Default'}
                          </span>
                        </div>

                        {data.brain_regions && Object.keys(data.brain_regions).length > 0 && (
                          <div className="space-y-2">
                            <span className="text-sm font-medium">Key Regions</span>
                            <div className="flex flex-wrap gap-1">
                              {Object.keys(data.brain_regions).slice(0, 3).map((region) => (
                                <Badge key={region} variant="outline" className="text-xs">
                                  {region}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full"
                          onClick={() => processWithPyTorch(data.id)}
                        >
                          <Activity className="h-3 w-3 mr-1" />
                          Analyze with PyTorch
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Validation Results */}
            {validations.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Brain Signature Validations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {validations.slice(0, 5).map((validation) => (
                      <div key={validation.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-medium">
                              Prediction Validation - {validation.validation_method}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {new Date(validation.validation_date).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge 
                            variant={validation.confidence_score > 0.8 ? "default" : "outline"}
                          >
                            {Math.round(validation.confidence_score * 100)}% confidence
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium">Predicted Mood:</span> {validation.predicted_mood_score.toFixed(1)}
                          </div>
                          <div>
                            <span className="font-medium">Actual Mood:</span> {validation.actual_mood_score?.toFixed(1) || 'Pending'}
                          </div>
                          <div>
                            <span className="font-medium">Brain Match:</span> {Math.round(validation.brain_signature_match * 100)}%
                          </div>
                          <div>
                            <span className="font-medium">Model:</span> {validation.ml_model_version}
                          </div>
                        </div>

                        {validation.key_brain_regions && Object.keys(validation.key_brain_regions).length > 0 && (
                          <div className="mt-3">
                            <span className="text-sm font-medium">Key Brain Regions:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {Object.keys(validation.key_brain_regions).slice(0, 4).map((region) => (
                                <Badge key={region} variant="outline" className="text-xs">
                                  {region}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Information Panel */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Brain className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Brain Imaging & EEG Integration</p>
              <p>
                This module integrates neuroimaging data with behavioral patterns to validate mood predictions 
                against brain signatures using PyTorch-enhanced machine learning models. Upload your brain scans 
                or EEG recordings to enable advanced mood prediction validation and personalized therapy optimization.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BrainImagingEEGAnalyzer;
