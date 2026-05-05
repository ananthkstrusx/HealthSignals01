
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { Label } from '@/components/ui/label';

interface APISettingsSectionProps {
  settings: DiseaseProgressionSettings;
  toggleDiseaseEnabled: (diseaseType: keyof DiseaseProgressionSettings) => void;
}

const APISettingsSection: React.FC<APISettingsSectionProps> = ({
  settings,
  toggleDiseaseEnabled
}) => {
  // Define strongly typed disease types tuple
  const diseaseTypes = ['cvd', 'liver', 'prediabetes', 'copd', 'ckd'] as const;
  type DiseaseType = typeof diseaseTypes[number];

  const getAPITitle = (diseaseType: DiseaseType): string => {
    switch (diseaseType) {
      case 'cvd': return 'AI CVD Risk';
      case 'liver': return 'AI Liver Risk';
      case 'prediabetes': return 'AI Prediabetes Risk';
      case 'copd': return 'AI COPD Risk';
      case 'ckd': return 'AI CKD Risk';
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
        <CardTitle>API Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground mb-4">
          Enable or disable AI disease progression risk assessment models.
        </p>
        
        <div className="space-y-4">
          {/* Display toggle switches for all disease types */}
          {diseaseTypes.map((diseaseType) => {
            // Type-safe setting lookup with type guard
            const setting = settings[diseaseType];
            const typedSetting = isDiseaseTypeSettings(setting) ? setting : { enabled: false, apiKey: '', apiUrl: '', oauthPassword: '' };
              
            return (
              <div key={diseaseType} className="flex items-center justify-between border-b pb-2 last:border-0">
                <div>
                  <Label className="text-base font-medium">{getAPITitle(diseaseType)}</Label>
                  <p className="text-sm text-muted-foreground">
                    {typedSetting.enabled ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <Switch
                  checked={typedSetting.enabled}
                  onCheckedChange={() => toggleDiseaseEnabled(diseaseType)}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default APISettingsSection;
