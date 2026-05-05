import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Camera, 
  Stethoscope, 
  FlaskConical, 
  Brain, 
  Zap, 
  BarChart3, 
  AlertTriangle,
  Pill,
  Database,
  Activity
} from 'lucide-react';
import { AllergyImageAnalysis } from './AllergyImageAnalysis';
import { AllergySymptomQuestionnaire } from './AllergySymptomQuestionnaire';
import { AllergyLabIntegration } from './AllergyLabIntegration';
import { AllergyDrugDatabase } from './AllergyDrugDatabase';
import { AllergyMultimodalFusion } from './AllergyMultimodalFusion';
import { AllergySyntheticDataTab } from './AllergySyntheticDataTab';
import { AllergyLLMInterpretationTab } from './AllergyLLMInterpretationTab';
import { AllergyDashboard } from './AllergyDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

interface SkinAllergyDetectionModuleProps {
  imageUrl?: string;
  dermatologyAnalysisId?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

export const SkinAllergyDetectionModule: React.FC<SkinAllergyDetectionModuleProps> = ({
  imageUrl,
  dermatologyAnalysisId,
  onAnalysisComplete
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [analysisData, setAnalysisData] = useState<any>(null);

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: hasMLAccess } = useProprietaryAccess();

  const handleSubAnalysisComplete = (data: any) => {
    setAnalysisData((prev: any) => ({ ...prev, ...data }));
    onAnalysisComplete?.(data);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-orange-900">
            <AlertTriangle className="h-6 w-6" />
            AI Skin Allergy Detection
            <div className="flex gap-2">
              <Badge variant="outline" className="text-orange-700 bg-orange-100">
                Multimodal AI
              </Badge>
              <Badge variant="outline" className="text-red-700 bg-red-100">
                Clinical Decision Support
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-orange-800 text-sm">
            Advanced AI-powered skin allergy detection combining image analysis, symptom assessment, 
            lab data integration, and drug allergy screening with LLaMA-3 powered clinical interpretation.
          </p>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger 
                value="dashboard" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <BarChart3 className="h-4 w-4 flex-shrink-0" />
                Dashboard
              </TabsTrigger>
              
              <TabsTrigger 
                value="image-analysis" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <Camera className="h-4 w-4 flex-shrink-0" />
                Image
              </TabsTrigger>
              
              <TabsTrigger 
                value="symptoms" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <Stethoscope className="h-4 w-4 flex-shrink-0" />
                Symptoms
              </TabsTrigger>
              
              <TabsTrigger 
                value="lab-data" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <FlaskConical className="h-4 w-4 flex-shrink-0" />
                Lab Data
              </TabsTrigger>
              
              <TabsTrigger 
                value="drug-allergy" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <Pill className="h-4 w-4 flex-shrink-0" />
                Drug
              </TabsTrigger>
              
              <TabsTrigger 
                value="ai-fusion" 
                className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
              >
                <Brain className="h-4 w-4 flex-shrink-0" />
                AI Fusion
              </TabsTrigger>

              {hasMLAccess && (
                <>
                  <TabsTrigger 
                    value="synthetic-data" 
                    className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
                  >
                    <Database className="h-4 w-4 flex-shrink-0" />
                    Synthetic
                  </TabsTrigger>
                  
                  <TabsTrigger 
                    value="llm-interpretation" 
                    className="flex items-center gap-1 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0"
                  >
                    <Zap className="h-4 w-4 flex-shrink-0" />
                    LLM
                  </TabsTrigger>
                </>
              )}
            </TabsList>
          </div>
        </div>

        <TabsContent value="dashboard">
          <AllergyDashboard 
            analysisData={analysisData}
            imageUrl={imageUrl}
          />
        </TabsContent>

        <TabsContent value="image-analysis">
          <AllergyImageAnalysis
            imageUrl={imageUrl}
            onAnalysisComplete={handleSubAnalysisComplete}
          />
        </TabsContent>

        <TabsContent value="symptoms">
          <AllergySymptomQuestionnaire
            onDataComplete={handleSubAnalysisComplete}
          />
        </TabsContent>

        <TabsContent value="lab-data">
          <AllergyLabIntegration
            onDataComplete={handleSubAnalysisComplete}
          />
        </TabsContent>

        <TabsContent value="drug-allergy">
          <AllergyDrugDatabase
            onDataComplete={handleSubAnalysisComplete}
          />
        </TabsContent>

        <TabsContent value="ai-fusion">
          <AllergyMultimodalFusion
            analysisData={analysisData}
            onAnalysisComplete={handleSubAnalysisComplete}
          />
        </TabsContent>

        {hasMLAccess && (
          <>
            <TabsContent value="synthetic-data">
              <AllergySyntheticDataTab />
            </TabsContent>

            <TabsContent value="llm-interpretation">
              <AllergyLLMInterpretationTab
                analysisData={analysisData}
                onInterpretationComplete={handleSubAnalysisComplete}
              />
            </TabsContent>
          </>
        )}
      </Tabs>

      {analysisData && (
        <Alert className="bg-green-50 border-green-200">
          <Activity className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Analysis Updated!</strong> Your allergy assessment data has been updated. 
            View the complete analysis in the Dashboard tab.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};