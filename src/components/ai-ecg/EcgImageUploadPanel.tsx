
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Upload, Image, Brain, Zap } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAiEcg } from '@/hooks/useAiEcg';
import { ImageUploadTab } from './components/ImageUploadTab';
import EcgResults from './EcgResults';

interface FormData {
  ecgType: "1-lead" | "12-lead";
  aiModel: string;
}

export function EcgImageUploadPanel() {
  const { handleEcgAnalysis, analyzing } = useAiEcg();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const form = useForm<FormData>({
    defaultValues: {
      ecgType: "12-lead",
      aiModel: "PyTorch-ECG-v4.1-MultiModal"
    }
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setImageFile(null);
  };

  const onSubmit = async (data: FormData) => {
    if (!imageFile) return;

    const ecgData = {
      imageData: imagePreview,
      ecgType: data.ecgType,
      multiModalEnhanced: true,
      proprietaryPipeline: {
        inputModality: ['image', 'metadata'],
        featureExtraction: ['DenseNet', 'SwinUNETR'],
        enhancements: ['MACA', 'VORI', 'TIE', 'FCUI', 'MEFE']
      }
    };

    try {
      const result = await handleEcgAnalysis(ecgData, data.ecgType, data.aiModel);
      setAnalysisResult(result);
    } catch (error) {
      console.error('Analysis failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-6 w-6" />
            ECG Image Upload & Analysis
            <Badge variant="outline">Multi-Modal Enhanced</Badge>
          </CardTitle>
          <CardDescription>
            Upload ECG images for proprietary, PyTorch-enhanced analysis with multi-modal fusion pipeline featuring 
            advanced melanin-aware processing, vascular-ocular risk assessment, and fairness-calibrated uncertainty quantification
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <ImageUploadTab
              imagePreview={imagePreview}
              onImageUpload={handleImageUpload}
              onRemoveImage={handleRemoveImage}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">ECG Type</label>
                <select 
                  {...form.register('ecgType')}
                  className="w-full mt-1 p-2 border rounded-md"
                >
                  <option value="1-lead">1-Lead ECG</option>
                  <option value="12-lead">12-Lead ECG</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">AI Model</label>
                <select 
                  {...form.register('aiModel')}
                  className="w-full mt-1 p-2 border rounded-md"
                >
                  <option value="PyTorch-ECG-v4.1-MultiModal">PyTorch ECG v4.1 Multi-Modal</option>
                  <option value="PyTorch-ECG-v4.1-Enhanced">PyTorch ECG v4.1 Enhanced</option>
                  <option value="Standard-ECG-Analysis">Standard ECG Analysis</option>
                </select>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Brain className="h-4 w-4" />
                Enhanced Multi-Modal Pipeline Features
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-blue-500" />
                    <span>MACA: Melanin-Aware Contrast Adaptation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-green-500" />
                    <span>VORI: Vascular-Ocular Risk Index</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-purple-500" />
                    <span>TIE: Temporal Integrity Estimator</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-orange-500" />
                    <span>FCUI: Fairness-Calibrated Uncertainty</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-red-500" />
                    <span>MEFE: Multi-Analyte Event Fusion</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-3 w-3 text-teal-500" />
                    <span>Edge Deployment Optimization</span>
                  </div>
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={!imageFile || analyzing}
              className="w-full flex items-center gap-2"
            >
              <Image className="h-4 w-4" />
              {analyzing ? 'Analyzing with Multi-Modal Pipeline...' : 'Analyze ECG Image'}
            </Button>
          </form>

          {analysisResult && (
            <div className="mt-6">
              <EcgResults analysis={analysisResult} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
