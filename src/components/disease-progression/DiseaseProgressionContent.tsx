import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Loader2, Lock } from 'lucide-react';
import DiseaseAvailabilityChecker from './DiseaseAvailabilityChecker';
import SettingsView from './SettingsView';
import { RiskScoreHistoryTab } from './RiskScoreHistoryTab';
import { FieldAvailability } from '@/hooks/disease-progression/types';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { CVDRiskData } from '@/hooks/disease-progression/useCVDDataAvailability';
import { LiverRiskData } from '@/hooks/disease-progression/useLiverDataAvailability';
import { PrediabetesRiskData } from '@/hooks/disease-progression/usePrediabetesDataAvailability';
import { useAuth } from '@/contexts/AuthContext';

interface DiseaseProgressionContentProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: DiseaseProgressionSettings | null;
  setupCompleted: boolean;
  hookDataLoading: boolean;
  isDataLoading: boolean;
  cvdMandatoryFields: FieldAvailability[];
  cvdOptionalFields: FieldAvailability[];
  liverMandatoryFields: FieldAvailability[];
  liverOptionalFields: FieldAvailability[];
  prediabetesMandatoryFields: FieldAvailability[];
  prediabetesOptionalFields: FieldAvailability[];
  copdMandatoryFields: FieldAvailability[];
  copdOptionalFields: FieldAvailability[];
  toggleDiseaseEnabled: (diseaseType: keyof DiseaseProgressionSettings) => void;
  testConnection: (diseaseType: keyof DiseaseProgressionSettings) => Promise<void>;
  updateSettings: (newSettings: Partial<DiseaseProgressionSettings>) => Promise<void>;
  updateApiConfig?: (
    diseaseType: keyof DiseaseProgressionSettings,
    apiKey: string,
    apiUrl: string,
    oauthPassword: string
  ) => Promise<void>;
  persistCVDData?: (data: CVDRiskData) => Promise<{success: boolean, message?: string}>;
  persistLiverData?: (data: LiverRiskData) => Promise<{success: boolean, message?: string}>;
  persistPrediabetesData?: (data: PrediabetesRiskData) => Promise<{success: boolean, message?: string}>;
  isSuperUser: boolean;
}

import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

export const DiseaseProgressionContent: React.FC<DiseaseProgressionContentProps> = ({
  activeTab,
  setActiveTab,
  settings,
  setupCompleted,
  hookDataLoading,
  isDataLoading,
  cvdMandatoryFields,
  cvdOptionalFields,
  liverMandatoryFields,
  liverOptionalFields,
  prediabetesMandatoryFields,
  prediabetesOptionalFields,
  copdMandatoryFields,
  copdOptionalFields,
  toggleDiseaseEnabled,
  testConnection,
  updateSettings,
  updateApiConfig,
  persistCVDData,
  persistLiverData,
  persistPrediabetesData,
  isSuperUser
}) => {
  const { user } = useAuth();
  const { hasFullAccess } = useProprietaryAccess();

  // SECURITY FIX: Use server-validated access control
  const hasSettingsAccess = isSuperUser || hasFullAccess;

  if (!settings) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!setupCompleted) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Consent is required to proceed. Please provide consent in the settings tab.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <div className="relative w-full overflow-hidden">
        <div className="overflow-x-auto scrollbar-hide pb-1">
          <TabsList className="inline-flex gap-1 h-auto p-1 min-w-full">
            <TabsTrigger value="overview" className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
              Overview
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
              History
            </TabsTrigger>
            <TabsTrigger value="settings" disabled={!hasSettingsAccess} className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
              Settings
              {!hasSettingsAccess && <Lock className="ml-1 h-3 w-3" />}
            </TabsTrigger>
          </TabsList>
        </div>
      </div>

      <TabsContent value="overview" className="space-y-4 sm:space-y-6 mt-4">
        <div className="grid gap-4 sm:gap-6">
          <DiseaseAvailabilityChecker
            title="AI CVD Risk Assessment"
            description="Cardiovascular disease risk prediction using AI models"
            mandatoryFields={cvdMandatoryFields}
            optionalFields={cvdOptionalFields}
            enabled={settings.cvd?.enabled || false}
            onToggle={() => toggleDiseaseEnabled('cvd')}
            onTestConnection={() => testConnection('cvd')}
            persistData={persistCVDData}
          />

          <DiseaseAvailabilityChecker
            title="AI Liver Risk Assessment"
            description="Liver disease risk prediction using AI models"
            mandatoryFields={liverMandatoryFields}
            optionalFields={liverOptionalFields}
            enabled={settings.liver?.enabled || false}
            onToggle={() => toggleDiseaseEnabled('liver')}
            onTestConnection={() => testConnection('liver')}
            persistData={persistLiverData}
          />

          <DiseaseAvailabilityChecker
            title="AI Prediabetes Risk Assessment"
            description="Prediabetes risk prediction using AI models"
            mandatoryFields={prediabetesMandatoryFields}
            optionalFields={prediabetesOptionalFields}
            enabled={settings.prediabetes?.enabled || false}
            onToggle={() => toggleDiseaseEnabled('prediabetes')}
            onTestConnection={() => testConnection('prediabetes')}
            persistData={persistPrediabetesData}
          />

          <DiseaseAvailabilityChecker
            title="AI COPD Risk Assessment"
            description="COPD risk prediction using AI models"
            mandatoryFields={copdMandatoryFields}
            optionalFields={copdOptionalFields}
            enabled={settings.copd?.enabled || false}
            onToggle={() => toggleDiseaseEnabled('copd')}
            onTestConnection={() => testConnection('copd')}
          />

          <DiseaseAvailabilityChecker
            title="AI CKD Risk Assessment"
            description="Chronic kidney disease risk prediction using AI models"
            mandatoryFields={[]}
            optionalFields={[]}
            enabled={settings.ckd?.enabled || false}
            onToggle={() => toggleDiseaseEnabled('ckd')}
            onTestConnection={() => testConnection('ckd')}
          />
        </div>
      </TabsContent>

      <TabsContent value="history" className="space-y-4 sm:space-y-6 mt-4">
        <RiskScoreHistoryTab isLoading={isDataLoading} settings={settings} />
      </TabsContent>

      <TabsContent value="settings" className="space-y-4 sm:space-y-6 mt-4">
        {!hasSettingsAccess ? (
          <Card>
            <CardContent className="flex items-center justify-center p-8">
              <div className="text-center">
                <Lock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Access Restricted</h3>
                <p className="text-muted-foreground">
                  Access to settings is restricted to super users and authorized personnel only.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <SettingsView
            settings={settings}
            cvdMandatoryFields={cvdMandatoryFields}
            cvdOptionalFields={cvdOptionalFields}
            liverMandatoryFields={liverMandatoryFields}
            liverOptionalFields={liverOptionalFields}
            prediabetesMandatoryFields={prediabetesMandatoryFields}
            prediabetesOptionalFields={prediabetesOptionalFields}
            copdMandatoryFields={copdMandatoryFields}
            ckdMandatoryFields={[]}
            toggleDiseaseEnabled={toggleDiseaseEnabled}
            testAPIConnection={testConnection}
            updateApiConfig={updateApiConfig}
            persistCVDData={persistCVDData}
            persistLiverData={persistLiverData}
            persistPrediabetesData={persistPrediabetesData}
          />
        )}
      </TabsContent>
    </Tabs>
  );
};
