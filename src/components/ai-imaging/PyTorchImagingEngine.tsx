
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Stethoscope, 
  Eye, 
  Microscope, 
  Upload,
  Cpu,
  Zap,
  Activity,
  Camera,
  Heart,
  AlertTriangle
} from 'lucide-react';
import { useAiImaging } from '@/hooks/useAiImaging';
import { ImagingAnalysis } from '@/services/aiImagingService';

const PyTorchImagingEngine: React.FC = () => {
  const [selectedModality, setSelectedModality] = useState('chest-xray');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  
  const { handleImageUpload, handleImageAnalysis } = useAiImaging();

  const modalities = [
    {
      id: 'chest-xray',
      name: 'Chest X-ray Analysis',
      description: 'DenseNet-121 + GradCAM for pneumonia detection',
      icon: Stethoscope,
      architecture: 'DenseNet-121',
      capabilities: ['Pneumonia Detection', 'GradCAM Localization', 'Confidence Scoring'],
      color: 'bg-blue-50 border-blue-200'
    },
    {
      id: 'brain-mri',
      name: 'Brain MRI/CT Analysis',
      description: 'SwinUNETR + MONAI for tumor segmentation',
      icon: Brain,
      architecture: 'SwinUNETR',
      capabilities: ['Tumor Segmentation', '3D Volume Analysis', 'Uncertainty Estimation'],
      color: 'bg-purple-50 border-purple-200'
    },
    {
      id: 'ultrasound',
      name: 'Ultrasound Analysis',
      description: '3D CNN + LSTM for thyroid nodule detection',
      icon: Activity,
      architecture: '3D CNN-LSTM',
      capabilities: ['Nodule Detection', 'Temporal Analysis', 'Real-time Processing'],
      color: 'bg-green-50 border-green-200'
    },
    {
      id: 'endoscopy',
      name: 'Endoscopy Analysis',
      description: 'CNN-RNN pipeline for polyp detection',
      icon: Eye,
      architecture: 'CNN-RNN',
      capabilities: ['Polyp Detection', 'Temporal Tracking', 'Anomaly Scoring'],
      color: 'bg-orange-50 border-orange-200'
    },
    {
      id: 'neuroimaging',
      name: 'Neuroimaging Analysis',
      description: 'Hybrid CNN-RNN for Alzheimer\'s detection',
      icon: Microscope,
      architecture: 'Hybrid CNN-RNN',
      capabilities: ['Alzheimer\'s Detection', 'Longitudinal Analysis', 'Atrophy Tracking'],
      color: 'bg-red-50 border-red-200'
    }
  ];

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const handleAnalysis = async () => {
    if (!uploadedFile) return;

    setIsProcessing(true);
    try {
      // Upload image first
      const imageUrl = await handleImageUpload(uploadedFile);
      if (!imageUrl) throw new Error('Failed to upload image');

      // Get modality configuration
      const modality = modalities.find(m => m.id === selectedModality);
      const imageType = getImageType(selectedModality);
      const bodyPart = getBodyPart(selectedModality);

      // Perform PyTorch analysis
      const result = await handleImageAnalysis(
        imageUrl,
        imageType,
        bodyPart,
        `PyTorch-${modality?.architecture || 'Unknown'}`
      );

      setAnalysisResult(result);
    } catch (error) {
      console.error('PyTorch analysis failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const getImageType = (modalityId: string): ImagingAnalysis['image_type'] => {
    const typeMap: Record<string, ImagingAnalysis['image_type']> = {
      'chest-xray': 'x-ray',
      'brain-mri': 'mri',
      'ultrasound': 'ultrasound',
      'endoscopy': 'other',
      'neuroimaging': 'mri'
    };
    return typeMap[modalityId] || 'other';
  };

  const getBodyPart = (modalityId: string): string => {
    const partMap: Record<string, string> = {
      'chest-xray': 'chest',
      'brain-mri': 'brain',
      'ultrasound': 'thyroid',
      'endoscopy': 'colon',
      'neuroimaging': 'brain'
    };
    return partMap[modalityId] || 'unknown';
  };

  const selectedModalityData = modalities.find(m => m.id === selectedModality);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            PyTorch Medical Imaging Engine
          </CardTitle>
          <Alert>
            <Cpu className="h-4 w-4" />
            <AlertDescription>
              Advanced PyTorch models with MONAI, DenseNet, SwinUNETR architectures. 
              Edge-optimized with ONNX conversion and quantization support.
            </AlertDescription>
          </Alert>
        </CardHeader>
      </Card>

      {/* Modality Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Analysis Modality</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modalities.map((modality) => {
              const Icon = modality.icon;
              return (
                <Card
                  key={modality.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedModality === modality.id
                      ? 'ring-2 ring-purple-500 ' + modality.color
                      : modality.color
                  }`}
                  onClick={() => setSelectedModality(modality.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Icon className="h-6 w-6 text-purple-600 flex-shrink-0 mt-1" />
                      <div className="flex-1">
                        <h3 className="font-medium text-sm">{modality.name}</h3>
                        <p className="text-xs text-gray-600 mt-1">{modality.description}</p>
                        <Badge variant="outline" className="mt-2 text-xs">
                          {modality.architecture}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Analysis Configuration */}
      {selectedModalityData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <selectedModalityData.icon className="h-5 w-5" />
              {selectedModalityData.name} Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Architecture</h4>
                <Badge variant="secondary">{selectedModalityData.architecture}</Badge>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Capabilities</h4>
                <div className="space-y-1">
                  {selectedModalityData.capabilities.map((capability, index) => (
                    <div key={index} className="text-xs text-gray-600">• {capability}</div>
                  ))}
                </div>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Edge Optimization</h4>
                <div className="space-y-1">
                  <div className="text-xs text-gray-600">• ONNX Conversion</div>
                  <div className="text-xs text-gray-600">• Quantization Ready</div>
                  <div className="text-xs text-gray-600">• TorchScript Export</div>
                </div>
              </div>
            </div>

            {/* File Upload */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <div className="text-center">
                <Upload className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                <div className="text-sm font-medium text-gray-900 mb-1">
                  Upload Medical Image
                </div>
                <div className="text-xs text-gray-600 mb-4">
                  Supports: DICOM, NIfTI (.nii.gz), PNG, JPG formats
                </div>
                <input
                  type="file"
                  accept=".dcm,.nii,.nii.gz,.png,.jpg,.jpeg"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
                >
                  Choose File
                </label>
                {uploadedFile && (
                  <div className="mt-2 text-sm text-gray-600">
                    Selected: {uploadedFile.name}
                  </div>
                )}
              </div>
            </div>

            {/* Analysis Button */}
            <Button
              onClick={handleAnalysis}
              disabled={!uploadedFile || isProcessing}
              className="w-full"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing with PyTorch...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Start PyTorch Analysis
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              PyTorch Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-green-50 rounded-lg border">
                <Heart className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">
                  {analysisResult.confidence_score?.toFixed(2)}%
                </div>
                <div className="text-sm text-green-700">Confidence</div>
              </div>
              
              <div className="text-center p-3 bg-blue-50 rounded-lg border">
                <Zap className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">
                  {analysisResult.pytorch_analysis?.pytorch_model_info?.inference_time_ms || 'N/A'}ms
                </div>
                <div className="text-sm text-blue-700">Inference Time</div>
              </div>
              
              <div className="text-center p-3 bg-purple-50 rounded-lg border">
                <Brain className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <div className="text-sm font-bold text-purple-600 truncate">
                  {selectedModalityData?.architecture}
                </div>
                <div className="text-sm text-purple-700">Model Used</div>
              </div>
              
              <div className="text-center p-3 bg-orange-50 rounded-lg border">
                <Activity className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-orange-600">
                  {analysisResult.uncertainty_metrics?.epistemic_uncertainty?.toFixed(1) || 'N/A'}%
                </div>
                <div className="text-sm text-orange-700">Uncertainty</div>
              </div>
            </div>

            <Tabs defaultValue="findings" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="findings">Findings</TabsTrigger>
                <TabsTrigger value="neural">Neural Analysis</TabsTrigger>
                <TabsTrigger value="features">Features</TabsTrigger>
                <TabsTrigger value="deployment">Edge Deployment</TabsTrigger>
              </TabsList>

              <TabsContent value="findings" className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">Primary Findings</h4>
                  <p className="text-sm text-gray-700">{analysisResult.findings}</p>
                </div>
                
                {analysisResult.detected_conditions && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium mb-2">Detected Conditions</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysisResult.detected_conditions.map((condition: string, index: number) => (
                        <Badge key={index} variant="outline">{condition}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="neural" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-medium mb-2">Segmentation Results</h4>
                    {analysisResult.neural_correlates?.anatomical_segmentation && 
                      Object.entries(analysisResult.neural_correlates.anatomical_segmentation).map(([key, value]: [string, any]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                          <span>{value.toFixed(1)}%</span>
                        </div>
                      ))
                    }
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium mb-2">Tissue Classification</h4>
                    {analysisResult.neural_correlates?.tissue_classification && 
                      Object.entries(analysisResult.neural_correlates.tissue_classification).map(([key, value]: [string, any]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                          <span>{value.toFixed(1)}%</span>
                        </div>
                      ))
                    }
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="features" className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">Deep Feature Analysis</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Layer 1 Features:</span>
                      <span className="ml-2">{analysisResult.feature_importance?.layer1_features?.length || 0} features</span>
                    </div>
                    <div>
                      <span className="font-medium">Global Features:</span>
                      <span className="ml-2">{analysisResult.feature_importance?.global_features?.length || 0} features</span>
                    </div>
                    <div>
                      <span className="font-medium">Edge Detection:</span>
                      <span className="ml-2">{analysisResult.feature_importance?.edge_detection?.toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="font-medium">Texture Analysis:</span>
                      <span className="ml-2">{analysisResult.feature_importance?.texture_analysis?.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="deployment" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg text-center">
                    <Cpu className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <h4 className="font-medium mb-1">ONNX Ready</h4>
                    <p className="text-xs text-gray-600">Model converted for edge deployment</p>
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-lg text-center">
                    <Zap className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <h4 className="font-medium mb-1">Quantized</h4>
                    <p className="text-xs text-gray-600">INT8 quantization for speed</p>
                  </div>
                  
                  <div className="p-4 bg-purple-50 rounded-lg text-center">
                    <Camera className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                    <h4 className="font-medium mb-1">Real-time</h4>
                    <p className="text-xs text-gray-600">Optimized for live video</p>
                  </div>
                </div>
                
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Edge deployment optimizations include TorchScript conversion, quantization-aware training, 
                    and multi-threaded buffer readers for real-time ultrasound and endoscopy analysis.
                  </AlertDescription>
                </Alert>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PyTorchImagingEngine;
