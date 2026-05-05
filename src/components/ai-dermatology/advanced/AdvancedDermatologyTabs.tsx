
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, Eye, Activity, Shield, Users, Globe } from 'lucide-react';
import { SkinGPTInferencePanel } from '@/components/ai-dermatology/skingpt/SkinGPTInferencePanel';
import { SkinAllergyDetectionModule } from '@/components/ai-dermatology/allergy/SkinAllergyDetectionModule';
import { MultispectralAnalysisPanel } from './MultispectralAnalysisPanel';
import { EdgeClassificationPanel } from './EdgeClassificationPanel';
import { TemporalMonitoringPanel } from './TemporalMonitoringPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

interface AdvancedDermatologyTabsProps {
  imageUrl?: string;
  dermatologyAnalysisId?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

export const AdvancedDermatologyTabs: React.FC<AdvancedDermatologyTabsProps> = ({
  imageUrl,
  dermatologyAnalysisId,
  onAnalysisComplete
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('skingpt-inference');

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: hasSkinGPTAccess } = useProprietaryAccess();

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-1 h-auto p-1">
        {hasSkinGPTAccess && (
          <TabsTrigger value="skingpt-inference" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
            <Brain className="h-3 w-3 md:h-4 md:w-4" />
            <span className="text-center">SkinGPT Inference</span>
          </TabsTrigger>
        )}
        <TabsTrigger value="multispectral" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Eye className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Multispectral</span>
        </TabsTrigger>
        <TabsTrigger value="edge-ai" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Activity className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Edge AI</span>
        </TabsTrigger>
        <TabsTrigger value="temporal" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Activity className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Temporal Monitor</span>
        </TabsTrigger>
        <TabsTrigger value="bias-aware" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Shield className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Bias-Aware</span>
        </TabsTrigger>
        <TabsTrigger value="population" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Users className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Population Health</span>
        </TabsTrigger>
        <TabsTrigger value="allergy-detection" className="flex flex-col items-center gap-1 text-xs p-2 h-auto">
          <Activity className="h-3 w-3 md:h-4 md:w-4" />
          <span className="text-center">Allergy Detection</span>
        </TabsTrigger>
      </TabsList>

      {hasSkinGPTAccess && (
        <TabsContent value="skingpt-inference" className="space-y-4">
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-purple-900 mb-2 flex items-center gap-2">
              <Brain className="h-5 w-5" />
              SkinGPT Inference Engine
              <Badge variant="outline" className="text-purple-700">
                LLM-Powered
              </Badge>
            </h2>
            <p className="text-purple-700 text-sm">
              Advanced language model for dermatology with cultural adaptation, differential diagnosis, 
              and GraceLink narrative generation for kin engagement.
            </p>
          </div>
          
          <SkinGPTInferencePanel 
            imageUrl={imageUrl}
            dermatologyAnalysisId={dermatologyAnalysisId}
            onInferenceComplete={onAnalysisComplete}
          />
        </TabsContent>
      )}

      <TabsContent value="multispectral" className="space-y-4">
        <MultispectralAnalysisPanel 
          imageUrl={imageUrl}
          onAnalysisComplete={onAnalysisComplete}
        />
      </TabsContent>

      <TabsContent value="edge-ai" className="space-y-4">
        <EdgeClassificationPanel 
          imageUrl={imageUrl}
          onAnalysisComplete={onAnalysisComplete}
        />
      </TabsContent>

      <TabsContent value="temporal" className="space-y-4">
        <TemporalMonitoringPanel 
          imageUrl={imageUrl}
          onAnalysisComplete={onAnalysisComplete}
        />
      </TabsContent>

      <TabsContent value="bias-aware" className="space-y-4">
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-purple-900 mb-2 flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Bias-Aware Risk Stratification
            <Badge variant="outline" className="text-purple-700">
              Equity-Focused
            </Badge>
          </h2>
          <p className="text-purple-700 text-sm">
            Fairness-aware machine learning with bias detection and mitigation across demographic groups.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-lg border">
            <h3 className="font-semibold mb-2">Bias Metrics</h3>
            <div className="space-y-2 text-sm">
              <div>Demographic parity: 0.95</div>
              <div>Equalized odds: 0.92</div>
              <div>Calibration: 0.88</div>
              <div>Individual fairness: 0.91</div>
            </div>
          </div>
          
          <div className="p-4 bg-white rounded-lg border">
            <h3 className="font-semibold mb-2">Mitigation Strategies</h3>
            <div className="space-y-2 text-sm">
              <div>Pre-processing: Data augmentation</div>
              <div>In-processing: Adversarial debiasing</div>
              <div>Post-processing: Threshold optimization</div>
              <div>Continuous monitoring: Drift detection</div>
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="population" className="space-y-4">
        <div className="bg-gradient-to-r from-cyan-50 to-blue-50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-cyan-900 mb-2 flex items-center gap-2">
            <Users className="h-5 w-5" />
            Population Health Analytics
            <Badge variant="outline" className="text-cyan-700">
              Epidemiological
            </Badge>
          </h2>
          <p className="text-cyan-700 text-sm">
            Population-level insights and epidemiological analysis for public health decision-making.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-white rounded-lg border">
            <h3 className="font-semibold mb-2">Geographic Distribution</h3>
            <div className="space-y-2 text-sm">
              <div>Urban prevalence: 15.3%</div>
              <div>Rural prevalence: 12.8%</div>
              <div>Coastal regions: 18.7%</div>
              <div>Mountain areas: 10.2%</div>
            </div>
          </div>
          
          <div className="p-4 bg-white rounded-lg border">
            <h3 className="font-semibold mb-2">Demographic Patterns</h3>
            <div className="space-y-2 text-sm">
              <div>Age 20-40: 22.1%</div>
              <div>Age 40-60: 35.7%</div>
              <div>Age 60+: 42.2%</div>
              <div>Gender ratio: 1.3:1 (M:F)</div>
            </div>
          </div>
          
          <div className="p-4 bg-white rounded-lg border">
            <h3 className="font-semibold mb-2">Risk Factors</h3>
            <div className="space-y-2 text-sm">
              <div>Sun exposure: 67.8%</div>
              <div>Family history: 23.4%</div>
              <div>Occupational: 12.9%</div>
              <div>Genetic markers: 8.7%</div>
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="allergy-detection" className="space-y-4">
        <SkinAllergyDetectionModule
          imageUrl={imageUrl}
          dermatologyAnalysisId={dermatologyAnalysisId}
          onAnalysisComplete={onAnalysisComplete}
        />
      </TabsContent>
    </Tabs>
  );
};
