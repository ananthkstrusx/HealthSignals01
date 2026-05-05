import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Activity, FileText, TrendingUp, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PatientAssessment } from '@/components/cognitive/PatientAssessment';
import { ClinicianValidation } from '@/components/cognitive/ClinicianValidation';
import { CognitiveTestBattery } from '@/components/acuvital/cognitive/CognitiveTestBattery';
import { CognitiveCompositeIndex } from '@/components/acuvital/cognitive/CognitiveCompositeIndex';
import { CognitiveHistory } from '@/components/acuvital/cognitive/CognitiveHistory';
import { useIsMobile } from '@/hooks/use-mobile';

const AICognitive: React.FC = () => {
  const [activeTab, setActiveTab] = useState('assessment');
  const isMobile = useIsMobile();
  const [cognitiveIndices, setCognitiveIndices] = useState({
    memory: 0,
    attention: 0,
    language: 0,
    executive: 0
  });

  useEffect(() => {
    const handleAssessmentComplete = (event: CustomEvent) => {
      const { testResults } = event.detail;
      
      const indices = {
        memory: 0,
        attention: 0,
        language: 0,
        executive: 0
      };

      const counts = {
        memory: 0,
        attention: 0,
        language: 0,
        executive: 0
      };

      testResults.forEach((result: any) => {
        if (result.scoring?.normalizedScore) {
          indices[result.testType as keyof typeof indices] += result.scoring.normalizedScore;
          counts[result.testType as keyof typeof counts]++;
        }
      });

      Object.keys(indices).forEach(key => {
        const k = key as keyof typeof indices;
        if (counts[k] > 0) {
          indices[k] = Math.round(indices[k] / counts[k]);
        }
      });

      setCognitiveIndices(indices);
      setActiveTab('fusion');
    };

    window.addEventListener('cognitive-assessment-complete', handleAssessmentComplete as EventListener);

    return () => {
      window.removeEventListener('cognitive-assessment-complete', handleAssessmentComplete as EventListener);
    };
  }, []);

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-7xl">
      <div className="mb-4 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <Brain className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">AI Cognitive Assessment</h1>
          </div>
          <Badge variant="secondary" className="w-fit">Clinical Grade • Multimodal</Badge>
        </div>
        <p className="text-sm sm:text-base text-muted-foreground">
          Speech and text-based cognitive testing • Memory, Attention, Language, Executive Function
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className={`grid w-full ${isMobile ? 'grid-cols-3' : 'grid-cols-5'}`}>
          <TabsTrigger value="assessment" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Brain className="h-3 w-3 sm:h-4 sm:w-4" />
            {!isMobile && 'Test'}
          </TabsTrigger>
          <TabsTrigger value="fusion" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Activity className="h-3 w-3 sm:h-4 sm:w-4" />
            {!isMobile && 'Results'}
          </TabsTrigger>
          {!isMobile && (
            <>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                History
              </TabsTrigger>
              <TabsTrigger value="clinician" className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Validation
              </TabsTrigger>
            </>
          )}
          <TabsTrigger value="reports" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
            {!isMobile && 'Info'}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assessment" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <CognitiveTestBattery />
        </TabsContent>

        <TabsContent value="fusion" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <CognitiveCompositeIndex
            memoryIndex={cognitiveIndices.memory}
            attentionIndex={cognitiveIndices.attention}
            languageIndex={cognitiveIndices.language}
            executiveIndex={cognitiveIndices.executive}
          />
        </TabsContent>

        <TabsContent value="history" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <CognitiveHistory />
        </TabsContent>

        <TabsContent value="clinician" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <ClinicianValidation />
        </TabsContent>

        <TabsContent value="reports" className="space-y-4 sm:space-y-6 mt-4 sm:mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">About Cognitive Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Test Categories</h3>
                <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                  <li><strong>Memory Test:</strong> Word recall, retention quality, semantic coherence</li>
                  <li><strong>Attention Test:</strong> Focus, sustained attention, response accuracy</li>
                  <li><strong>Language Test:</strong> Verbal fluency, vocabulary diversity, comprehension</li>
                  <li><strong>Executive Function:</strong> Planning, problem-solving, logical reasoning</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Input Modes</h3>
                <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
                  <li><strong>Text Mode:</strong> Type responses using keyboard input</li>
                  <li><strong>Speech Mode:</strong> Voice recognition via Web Speech API</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-2 text-sm sm:text-base">AI Processing & Model</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-2">
                  Responses analyzed using advanced LLM for semantic accuracy, verbal fluency, 
                  logical coherence, vocabulary diversity, and response latency. Normalized for age with clinical interpretations.
                </p>
                <div className="p-2 sm:p-3 bg-muted rounded-lg text-xs">
                  <p className="font-semibold mb-1">LLM Model:</p>
                  <code className="text-primary">google/gemini-2.5-flash</code>
                  <p className="text-muted-foreground mt-1">
                    Optimized for clinical cognitive assessment
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2 text-sm sm:text-base">Dynamic Question Generation</h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Assessment questions are uniquely generated for each session to ensure test validity and prevent memorization. 
                  Each cognitive domain uses varied prompts while maintaining clinical standardization.
                </p>
              </div>

              <div className="p-3 bg-yellow-50 dark:bg-yellow-950 rounded-lg text-xs">
                <p className="font-semibold mb-1">Clinical Disclaimer</p>
                <p className="text-muted-foreground">
                  This is a screening tool, not a diagnostic instrument. Consult a qualified healthcare 
                  professional or neuropsychologist for comprehensive cognitive evaluation.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-4 sm:mt-8 p-4 sm:p-6 bg-muted rounded-lg">
        <h3 className="font-semibold mb-3 text-sm sm:text-base">System Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm">
          <div>
            <h4 className="font-medium mb-1">Capabilities:</h4>
            <ul className="text-muted-foreground space-y-1">
              <li>• Multimodal speech & text input</li>
              <li>• Real-time LLM scoring</li>
              <li>• Age-normalized indices</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-1">Compliance:</h4>
            <ul className="text-muted-foreground space-y-1">
              <li>• Clinical-grade assessment</li>
              <li>• HIPAA/GDPR ready</li>
              <li>• Auditable results</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-1">AI Engine:</h4>
            <ul className="text-muted-foreground space-y-1">
              <li>• Lovable AI (Gemini 2.5)</li>
              <li>• Semantic analysis</li>
              <li>• Response latency tracking</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AICognitive;
