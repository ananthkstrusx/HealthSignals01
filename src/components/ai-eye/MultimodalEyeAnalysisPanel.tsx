
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, Play, Eye, Activity, Brain } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import MultimodalResultsDisplay from './MultimodalResultsDisplay';

const MultimodalEyeAnalysisPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [eyeFile, setEyeFile] = useState<File | null>(null);
  const [faceVideoFile, setFaceVideoFile] = useState<File | null>(null);
  const [results, setResults] = useState<any>(null);

  const handleEyeUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setEyeFile(file);
    }
  };

  const handleFaceVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFaceVideoFile(file);
    }
  };

  const runMultimodalAnalysis = async () => {
    if (!user || !eyeFile || !faceVideoFile) {
      toast({
        title: "Missing Requirements",
        description: "Please upload both eye image and facial video for multimodal analysis",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);

    try {
      // Call the PyTorch multimodal analysis edge function
      const response = await fetch('/functions/v1/pytorch-eye-multimodal-ml', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          eyeImageData: await fileToBase64(eyeFile),
          faceVideoData: await fileToBase64(faceVideoFile),
          analysisType: 'multimodal_fusion',
          userId: user.id
        })
      });

      const analysisResult = await response.json();

      // Save results to Supabase
      const { data, error } = await supabase
        .from('ai_eye_analyses')
        .insert({
          user_id: user.id,
          ai_model: 'PyTorch-Multimodal-v2.1',
          analysis_type: 'multimodal_fusion',
          confidence_score: analysisResult.confidence_score,
          rppg_features: analysisResult.rppg_features,
          eye_features: analysisResult.eye_features,
          fused_representation: analysisResult.fused_representation,
          diagnosis: analysisResult.diagnosis,
          gaze_direction: analysisResult.gaze_direction,
          attention_map: analysisResult.attention_map,
          neurological_indicators: analysisResult.neurological_indicators,
          diabetic_retinopathy_risk: analysisResult.diabetic_retinopathy_risk,
          glaucoma_risk: analysisResult.glaucoma_risk,
          processing_metadata: analysisResult.processing_metadata
        })
        .select()
        .single();

      if (error) throw error;

      setResults(analysisResult);
      toast({
        title: "Analysis Complete",
        description: `Multimodal eye analysis completed with ${analysisResult.confidence_score}% confidence`
      });

    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis Failed",
        description: "Failed to complete multimodal analysis",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  if (results) {
    return <MultimodalResultsDisplay results={results} onReset={() => setResults(null)} />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Multimodal rPPG + Eye Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Card className="border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Eye className="w-4 h-4" />
                  Eye Image Upload
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 text-center">
                  <Upload className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-3 sm:mb-4 text-gray-400" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEyeUpload}
                    className="hidden"
                    id="eye-upload"
                  />
                  <label htmlFor="eye-upload" className="cursor-pointer">
                    <Button variant="outline" size="sm" className="text-xs sm:text-sm">
                      Upload Eye Image
                    </Button>
                  </label>
                  {eyeFile && (
                    <p className="text-xs sm:text-sm text-green-600 mt-2 break-all">
                      {eyeFile.name} uploaded
                    </p>
                  )}
                  <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-700">
                    <p className="font-medium">Sample Data Available:</p>
                    <p>Retinal scan with diabetic markers</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Activity className="w-4 h-4" />
                  Facial Video Upload
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 text-center">
                  <Upload className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-3 sm:mb-4 text-gray-400" />
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFaceVideoUpload}
                    className="hidden"
                    id="video-upload"
                  />
                  <label htmlFor="video-upload" className="cursor-pointer">
                    <Button variant="outline" size="sm" className="text-xs sm:text-sm">
                      Upload Facial Video
                    </Button>
                  </label>
                  {faceVideoFile && (
                    <p className="text-xs sm:text-sm text-green-600 mt-2 break-all">
                      {faceVideoFile.name} uploaded
                    </p>
                  )}
                  <div className="mt-3 p-2 bg-purple-50 rounded text-xs text-purple-700">
                    <p className="font-medium">Sample Data Available:</p>
                    <p>30s facial video for rPPG analysis</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="text-center">
            <Button 
              onClick={runMultimodalAnalysis}
              disabled={!eyeFile || !faceVideoFile || isAnalyzing}
              size="lg"
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Play className="w-4 h-4 mr-2" />
              {isAnalyzing ? 'Analyzing...' : 'Run Multimodal Analysis'}
            </Button>
          </div>

          <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
            <h4 className="font-semibold mb-2 text-sm sm:text-base">Analysis Pipeline:</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 text-xs sm:text-sm">
              <div className="text-center">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-xs sm:text-sm font-medium">1</span>
                </div>
                <p className="leading-tight">rPPG Encoder (LSTM)</p>
              </div>
              <div className="text-center">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-xs sm:text-sm font-medium">2</span>
                </div>
                <p className="leading-tight">Eye Encoder (CNN)</p>
              </div>
              <div className="text-center">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-xs sm:text-sm font-medium">3</span>
                </div>
                <p className="leading-tight">Fusion (Transformer)</p>
              </div>
              <div className="text-center">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-1">
                  <span className="text-xs sm:text-sm font-medium">4</span>
                </div>
                <p className="leading-tight">Classification</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MultimodalEyeAnalysisPanel;
