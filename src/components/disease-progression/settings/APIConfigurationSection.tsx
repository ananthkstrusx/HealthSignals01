
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { APIKeyInput } from '../APIKeyInput';
import { Loader2 } from 'lucide-react';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';

interface APIConfigurationSectionProps {
  settings: DiseaseProgressionSettings;
  updateApiConfig: (
    diseaseType: keyof DiseaseProgressionSettings,
    apiKey: string,
    apiUrl: string,
    oauthPassword: string
  ) => Promise<void>;
  testConnection?: (diseaseType: keyof DiseaseProgressionSettings) => Promise<void>;
}

const APIConfigurationSection: React.FC<APIConfigurationSectionProps> = ({
  settings,
  updateApiConfig,
  testConnection
}) => {
  // Define strongly typed disease types tuple
  const diseaseTypes = ['cvd', 'liver', 'prediabetes', 'copd', 'ckd'] as const;
  type DiseaseType = typeof diseaseTypes[number];

  const getAPITitle = (diseaseType: DiseaseType): string => {
    switch (diseaseType) {
      case 'cvd': return 'AI CVD Risk API';
      case 'liver': return 'AI Liver Risk API';
      case 'prediabetes': return 'AI Prediabetes Risk API';
      case 'copd': return 'AI COPD Risk API';
      case 'ckd': return 'AI CKD Risk API';
    }
  };

  // Type guard for DiseaseTypeSettings
  const isDiseaseTypeSettings = (value: any): value is { 
    enabled: boolean; 
    apiKey: string | null; 
    apiUrl: string | null; 
    oauthPassword: string | null;
    lastSync?: string;
  } => {
    return typeof value === 'object' && value !== null && 'enabled' in value;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>API Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground mb-4">
          Configure API settings for disease progression models. You need to provide the API URL and Subscription Key (OAuth Password) for each enabled disease type.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Display API configuration for all disease types */}
          {diseaseTypes.map((diseaseType) => {
            // Type-safe setting lookup with type guard
            const setting = settings[diseaseType];
            const typedSetting = isDiseaseTypeSettings(setting) ? setting : { enabled: false, apiKey: '', apiUrl: '', oauthPassword: '' };
              
            return (
              <div key={diseaseType} className="col-span-1">
                <APIKeyInput
                  diseaseType={diseaseType}
                  title={getAPITitle(diseaseType)}
                  apiKey={typedSetting.apiKey || ''}
                  apiUrl={typedSetting.apiUrl || ''}
                  oauthPassword={typedSetting.oauthPassword || ''}
                  lastSync={typedSetting.lastSync}
                  isEnabled={typedSetting.enabled}
                  onSave={updateApiConfig}
                  onTestConnection={testConnection}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default APIConfigurationSection;
