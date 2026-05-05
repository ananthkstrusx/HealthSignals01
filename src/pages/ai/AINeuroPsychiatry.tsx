import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, Eye, Mic, Activity, TrendingUp, Settings, Users, Zap, Video } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import NeuroPsychDashboard from '@/components/ai-neuropsych/NeuroPsychDashboard';
import NeuroPsychFormulaeCalculator from '@/components/ai-neuropsych/NeuroPsychFormulaeCalculator';
import NeuroPsychDiagnosticEngine from '@/components/ai-neuropsych/NeuroPsychDiagnosticEngine';
import NeuroPsychAssessmentHistory from '@/components/ai-neuropsych/NeuroPsychAssessmentHistory';
import LLMInterpretationDashboard from '@/components/ai-neuropsych/LLMTuningDashboard';
import EEGDataVisualization from '@/components/ai-neuropsych/EEGDataVisualization';
import { VitalFusionCognitivePanel } from '@/components/ai-neuropsych/VitalFusionCognitivePanel';
import { SpeechAnalysisInterface } from '@/components/ai-neuropsych/speech/SpeechAnalysisInterface';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

const AINeuroPsychiatry: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-purple-700 text-lg sm:text-xl">
            <Brain className="h-5 w-5 sm:h-6 sm:w-6" />
            AI Neuro Psychiatry
          </CardTitle>
          <CardDescription className="text-sm">
            Advanced neuropsychiatric analysis with multi-modal AI integration, EEG processing, and cognitive assessment
          </CardDescription>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Badge variant="outline" className="text-purple-700 border-purple-300 text-xs sm:text-sm py-1">
              <Brain className="w-3 h-3 mr-1" />
              Multi-Modal
            </Badge>
            <Badge variant="outline" className="text-blue-700 border-blue-300 text-xs sm:text-sm py-1">
              <Activity className="w-3 h-3 mr-1" />
              Real-time
            </Badge>
            <Badge variant="outline" className="text-green-700 border-green-300 text-xs sm:text-sm py-1">
              <TrendingUp className="w-3 h-3 mr-1" />
              Predictive
            </Badge>
          </div>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide pb-1">
            <TabsList className="inline-flex gap-1 h-auto p-1 min-w-full">
              <TabsTrigger value="dashboard" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Activity className="h-3 w-3 flex-shrink-0" />
                <span>Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="vitalfusion" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Zap className="h-3 w-3 flex-shrink-0" />
                <span>VitalFusion</span>
              </TabsTrigger>
              <TabsTrigger value="diagnostic" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Zap className="h-3 w-3 flex-shrink-0" />
                <span>Diagnostic</span>
              </TabsTrigger>
              <TabsTrigger value="eeg" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Activity className="h-3 w-3 flex-shrink-0" />
                <span>EEG</span>
              </TabsTrigger>
              <TabsTrigger value="speech" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Mic className="h-3 w-3 flex-shrink-0" />
                <span>Speech</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Users className="h-3 w-3 flex-shrink-0" />
                <span>History</span>
              </TabsTrigger>
              <TabsTrigger value="llm-interpretation" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Settings className="h-3 w-3 flex-shrink-0" />
                <span>LLM</span>
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="dashboard" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroDashboard}
            icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <NeuroPsychDashboard />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="vitalfusion" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroVitalFusion}
            icon={<Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <VitalFusionCognitivePanel />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="diagnostic" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroDiagnostic}
            icon={<Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <NeuroPsychDiagnosticEngine />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="eeg" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroEEG}
            icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <EEGDataVisualization />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="speech" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroSpeech}
            icon={<Mic className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <SpeechAnalysisInterface />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="history" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroHistory}
            icon={<Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <NeuroPsychAssessmentHistory />
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="llm-interpretation" className="space-y-4 mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.neuroLLM}
            icon={<Settings className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <LLMInterpretationDashboard />
          </TabWithPreamble>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AINeuroPsychiatry;
