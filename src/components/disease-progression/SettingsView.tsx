
import React from 'react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Settings, Database, Zap } from 'lucide-react';
import APIConfigurationSection from './settings/APIConfigurationSection';
import DataAvailabilitySection from './settings/DataAvailabilitySection';
import DiseaseAvailabilityChecker from './DiseaseAvailabilityChecker';
import { FieldAvailability } from '@/hooks/disease-progression/types';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { CVDRiskData } from '@/hooks/disease-progression/useCVDDataAvailability';
import { LiverRiskData } from '@/hooks/disease-progression/useLiverDataAvailability';
import { PrediabetesRiskData } from '@/hooks/disease-progression/usePrediabetesDataAvailability';

interface SettingsViewProps {
  settings: DiseaseProgressionSettings;
  cvdMandatoryFields: FieldAvailability[];
  cvdOptionalFields: FieldAvailability[];
	liverMandatoryFields: FieldAvailability[];
  liverOptionalFields: FieldAvailability[];
	prediabetesMandatoryFields: FieldAvailability[];
  prediabetesOptionalFields: FieldAvailability[];
  copdMandatoryFields: FieldAvailability[];
  ckdMandatoryFields: FieldAvailability[];
  toggleDiseaseEnabled: (diseaseType: keyof DiseaseProgressionSettings) => void;
  testAPIConnection: (diseaseType: keyof DiseaseProgressionSettings) => Promise<void>;
  updateSettings?: (newSettings: Partial<DiseaseProgressionSettings>) => Promise<void>;
  updateApiConfig?: (
    diseaseType: keyof DiseaseProgressionSettings,
    apiKey: string,
    apiUrl: string,
    oauthPassword: string
  ) => Promise<void>;
  onEnableAll?: () => Promise<void>;
  isEnabling?: boolean;
  persistCVDData?: (data: CVDRiskData) => Promise<{success: boolean, message?: string}>;
  persistLiverData?: (data: LiverRiskData) => Promise<{success: boolean, message?: string}>;
  persistPrediabetesData?: (data: PrediabetesRiskData) => Promise<{success: boolean, message?: string}>;
}

const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  cvdMandatoryFields,
  cvdOptionalFields,
	liverMandatoryFields,
  liverOptionalFields,
	prediabetesMandatoryFields,
  prediabetesOptionalFields,
  copdMandatoryFields,
  ckdMandatoryFields,
  toggleDiseaseEnabled,
  testAPIConnection,
  updateApiConfig,
  persistCVDData,
  persistLiverData,
  persistPrediabetesData
}) => {
  return (
    <div className="container max-w-4xl mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold">
            <Settings className="mr-2 h-5 w-5 inline-block align-middle" />
            Disease Progression Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Configure settings for AI disease progression models.
          </p>

          {updateApiConfig && (
            <APIConfigurationSection 
              settings={settings}
              updateApiConfig={updateApiConfig}
              testConnection={testAPIConnection}
            />
          )}

          <DataAvailabilitySection
            settings={settings}
            cvdMandatoryFields={cvdMandatoryFields}
            cvdOptionalFields={cvdOptionalFields}
						liverMandatoryFields={liverMandatoryFields}
            liverOptionalFields={liverOptionalFields}
						prediabetesMandatoryFields={prediabetesMandatoryFields}
            prediabetesOptionalFields={prediabetesOptionalFields}
            copdMandatoryFields={copdMandatoryFields}
            ckdMandatoryFields={ckdMandatoryFields}
            toggleDiseaseEnabled={toggleDiseaseEnabled}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsView;
