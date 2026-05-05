
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { User, Database, Camera, Brain, MapPin, CheckCircle, Cpu } from 'lucide-react';
import RealDataDermatologyPanel from '@/components/ai-dermatology/RealDataDermatologyPanel';
import { SyntheticDermatologyGenerator } from '@/components/ai-dermatology/SyntheticDermatologyGenerator';
import { AdvancedDermatologyTabs } from '@/components/ai-dermatology/advanced/AdvancedDermatologyTabs';
import { DermatologyUploadFormWithBodyArea } from '@/components/ai-dermatology/DermatologyUploadFormWithBodyArea';
import { DermatologyResults } from '@/components/ai-dermatology/DermatologyResults';
import { SkinGPTLLMFineTuningTab } from '@/components/ai-dermatology/skingpt/SkinGPTLLMFineTuningTab';
import { SkinAllergyDetectionModule } from '@/components/ai-dermatology/allergy/SkinAllergyDetectionModule';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

const AIDermatology: React.FC = () => {
  const { user } = useAuth();
  const [latestAnalysis, setLatestAnalysis] = useState<any>(null);
  const { hasFullAccess: hasSkinGPTAccess } = useProprietaryAccess();
  const { isAdmin } = useSecurePermissions(user?.id);

  const isSuperUser = isAdmin();

  const handleAnalysisComplete = (analysis: any) => {
    console.log('AIDermatology - Analysis completed:', analysis);
    setLatestAnalysis({
      id: analysis.id,
      imageUrl: analysis.image_url,
      fullAnalysis: analysis
    });
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col space-y-3 sm:flex-row sm:justify-between sm:items-start">
        <div className="flex-1 min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">AI Dermatology</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">
            Advanced PyTorch-enhanced skin analysis with multispectral imaging, edge AI, temporal monitoring, bias-aware assessment, and body area mapping
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:flex-shrink-0">
          <Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1">
            <Database className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            Real Data
          </Badge>
          <Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1 bg-blue-50 text-blue-700 border-blue-200">
            <Cpu className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            Proprietary
          </Badge>
          <Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1 bg-purple-50 text-purple-700 border-purple-200">
            <Brain className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
            Advanced AI
          </Badge>
        </div>
      </div>

      {latestAnalysis?.fullAnalysis && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Analysis Complete!</strong> Your skin analysis has been completed. 
            View the results in the Advanced AI Modules tab or scroll down to see detailed results.
          </AlertDescription>
        </Alert>
      )}
      
      <Tabs defaultValue="body-mapping" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide pb-1">
            <TabsList className="inline-flex gap-1 h-auto p-1 w-full min-w-max">
              <TabsTrigger value="body-mapping" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Camera className="w-3 h-3 flex-shrink-0" />
                <span>Body Map</span>
              </TabsTrigger>
              <TabsTrigger value="real-data" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Database className="w-3 h-3 flex-shrink-0" />
                <span>Real Data</span>
              </TabsTrigger>
              <TabsTrigger value="allergy-detection" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <User className="w-3 h-3 flex-shrink-0" />
                <span>Allergy</span>
              </TabsTrigger>
              <TabsTrigger value="advanced-ai" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                <Brain className="w-3 h-3 flex-shrink-0" />
                <span>Advanced AI</span>
              </TabsTrigger>
              {hasSkinGPTAccess && (
                <TabsTrigger value="skingpt-llm" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                  <Cpu className="w-3 h-3 flex-shrink-0" />
                  <span>SkinGPT</span>
                </TabsTrigger>
              )}
              {isSuperUser && (
                <TabsTrigger value="synthetic-generator" className="flex items-center gap-1 px-3 py-2 text-xs whitespace-nowrap min-h-[44px]">
                  <MapPin className="w-3 h-3 flex-shrink-0" />
                  <span>Synthetic</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
        
        <TabsContent value="body-mapping" className="mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.dermBodyMapping}
            icon={<Camera className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <DermatologyUploadFormWithBodyArea onAnalysisComplete={handleAnalysisComplete} />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="real-data" className="mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.dermRealData}
            icon={<Database className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <RealDataDermatologyPanel onAnalysisComplete={handleAnalysisComplete} />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="allergy-detection" className="mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.dermAllergy}
            icon={<User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <SkinAllergyDetectionModule 
              imageUrl={latestAnalysis?.imageUrl}
              dermatologyAnalysisId={latestAnalysis?.id}
              onAnalysisComplete={handleAnalysisComplete}
            />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="advanced-ai" className="mt-4">
          <TabWithPreamble
            preamble={biomarkerTabPreambles.dermAdvancedAI}
            icon={<Brain className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <AdvancedDermatologyTabs 
              imageUrl={latestAnalysis?.imageUrl}
              dermatologyAnalysisId={latestAnalysis?.id}
              onAnalysisComplete={handleAnalysisComplete}
            />
          </TabWithPreamble>
        </TabsContent>
        
        {hasSkinGPTAccess && (
          <TabsContent value="skingpt-llm" className="mt-4">
            <TabWithPreamble
              preamble={biomarkerTabPreambles.dermSkinGPT}
              icon={<Cpu className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
            >
              <SkinGPTLLMFineTuningTab />
            </TabWithPreamble>
          </TabsContent>
        )}
        
        {isSuperUser && (
          <TabsContent value="synthetic-generator" className="mt-4">
            <TabWithPreamble
              preamble={biomarkerTabPreambles.dermSynthetic}
              icon={<MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
            >
              <SyntheticDermatologyGenerator />
            </TabWithPreamble>
          </TabsContent>
        )}
      </Tabs>

      {latestAnalysis?.fullAnalysis && (
        <div className="mt-6 sm:mt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">Latest Analysis Results</h2>
          <DermatologyResults analysis={latestAnalysis.fullAnalysis} />
        </div>
      )}
    </div>
  );
};

export default AIDermatology;
