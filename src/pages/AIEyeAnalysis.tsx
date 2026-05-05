
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Brain, Activity, Zap, Mic, Palette, Settings } from 'lucide-react';
import MultimodalEyeAnalysisPanel from '@/components/ai-eye/MultimodalEyeAnalysisPanel';
import GazeTrackingPanel from '@/components/ai-eye/GazeTrackingPanel';
import NeurologicalScreeningPanel from '@/components/ai-eye/NeurologicalScreeningPanel';
import RetinalDiagnosticsPanel from '@/components/ai-eye/RetinalDiagnosticsPanel';
import ENTDiagnosticsPanel from '@/components/ai-eye/ENTDiagnosticsPanel';
import FitzpatrickAwareNormalizer from '@/components/ai-eye/FitzpatrickAwareNormalizer';
import LLMInterpretationPanel from '@/components/ai-eye/LLMFineTuningPanel';

const AIEyeAnalysis: React.FC = () => {
  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Eye Analysis & SpectraSense Fusion</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            Advanced multimodal fusion combining SpectraSense signals with eye analysis for comprehensive health screening
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-sm sm:text-base px-3 py-2 sm:px-4">
            <Brain className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            PyTorch Models
          </Badge>
          <Badge variant="default" className="text-sm sm:text-base px-3 py-2 sm:px-4 bg-purple-600">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            Multimodal AI
          </Badge>
        </div>
      </div>
      
      <Card className="border-purple-200 bg-purple-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Eye className="h-6 w-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-900">Multimodal Fusion Technology</h3>
              <p className="text-sm text-purple-700">
                SpectraSense + Eye Analysis + ENT Diagnostics using LSTM-CNN hybrids with Fitzpatrick-aware calibration
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Tabs defaultValue="multimodal" className="w-full">
        <TabsList className="w-full grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 h-auto">
          <TabsTrigger value="multimodal" className="text-xs sm:text-sm p-2 sm:p-3">
            <Brain className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Multimodal</span>
            <span className="sm:hidden">Multi</span>
          </TabsTrigger>
          <TabsTrigger value="gaze" className="text-xs sm:text-sm p-2 sm:p-3">
            <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Gaze
          </TabsTrigger>
          <TabsTrigger value="neurological" className="text-xs sm:text-sm p-2 sm:p-3">
            <Activity className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Neurological</span>
            <span className="sm:hidden">Neuro</span>
          </TabsTrigger>
          <TabsTrigger value="retinal" className="text-xs sm:text-sm p-2 sm:p-3">
            <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Retinal
          </TabsTrigger>
          <TabsTrigger value="ent" className="text-xs sm:text-sm p-2 sm:p-3">
            <Mic className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            ENT
          </TabsTrigger>
          <TabsTrigger value="calibration" className="text-xs sm:text-sm p-2 sm:p-3">
            <Palette className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Calibration</span>
            <span className="sm:hidden">Calib</span>
          </TabsTrigger>
          <TabsTrigger value="llm-interpretation" className="text-xs sm:text-sm p-2 sm:p-3">
            <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            <span className="hidden sm:inline">LLM Interpretation</span>
            <span className="sm:hidden">LLM</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="multimodal">
          <MultimodalEyeAnalysisPanel />
        </TabsContent>
        
        <TabsContent value="gaze">
          <GazeTrackingPanel />
        </TabsContent>
        
        <TabsContent value="neurological">
          <NeurologicalScreeningPanel />
        </TabsContent>
        
        <TabsContent value="retinal">
          <RetinalDiagnosticsPanel />
        </TabsContent>
        
        <TabsContent value="ent">
          <div className="space-y-6">
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Mic className="h-6 w-6 text-green-600" />
                  <div>
                    <h3 className="font-semibold text-green-900">ENT Diagnostic Pipeline</h3>
                    <p className="text-sm text-green-700">
                      Cross-platform AI leveraging mic + camera for early ENT disorder detection
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <ENTDiagnosticsPanel />
          </div>
        </TabsContent>
        
        <TabsContent value="calibration">
          <div className="space-y-6">
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Palette className="h-6 w-6 text-orange-600" />
                  <div>
                    <h3 className="font-semibold text-orange-900">Fitzpatrick-Aware Processing</h3>
                    <p className="text-sm text-orange-700">
                      Proprietary skin tone calibration for optimal biomarker extraction across all skin types
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <FitzpatrickAwareNormalizer />
          </div>
        </TabsContent>

        <TabsContent value="llm-interpretation">
          <LLMInterpretationPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AIEyeAnalysis;
