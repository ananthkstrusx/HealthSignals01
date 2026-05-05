
import React from 'react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import DiseaseAvailabilityChecker from '../DiseaseAvailabilityChecker';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { FieldAvailability } from '@/hooks/disease-progression/types';

interface DataAvailabilitySectionProps {
  settings: DiseaseProgressionSettings;
  cvdMandatoryFields?: FieldAvailability[];
  cvdOptionalFields?: FieldAvailability[];
  liverMandatoryFields?: FieldAvailability[];
  liverOptionalFields?: FieldAvailability[];
  prediabetesMandatoryFields?: FieldAvailability[];
  prediabetesOptionalFields?: FieldAvailability[];
  copdMandatoryFields?: FieldAvailability[];
  ckdMandatoryFields?: FieldAvailability[];
  toggleDiseaseEnabled: (diseaseType: keyof DiseaseProgressionSettings) => void;
}

const DataAvailabilitySection: React.FC<DataAvailabilitySectionProps> = ({
  settings,
  cvdMandatoryFields = [],
  cvdOptionalFields = [],
  liverMandatoryFields = [],
  liverOptionalFields = [],
  prediabetesMandatoryFields = [],
  prediabetesOptionalFields = [],
  copdMandatoryFields = [],
  ckdMandatoryFields = [],
  toggleDiseaseEnabled
}) => {
  // Type guard for DiseaseTypeSettings to ensure type safety
  const getEnabledState = (diseaseKey: keyof DiseaseProgressionSettings): boolean => {
    const setting = settings[diseaseKey];
    return typeof setting === 'object' && setting !== null && 'enabled' in setting ? 
      !!setting.enabled : false;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Availability</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground mb-4">
          Check which disease progression models can be enabled based on available data
        </p>

        <div className="space-y-6">
          {/* CVD Risk */}
          <DiseaseAvailabilityChecker
            title="AI CVD Risk"
            description="Cardiovascular Disease Risk Assessment"
            mandatoryFields={cvdMandatoryFields}
            optionalFields={cvdOptionalFields}
            enabled={getEnabledState('cvd')}
            onToggle={() => toggleDiseaseEnabled('cvd')}
          />

          {/* Liver Risk */}
          <DiseaseAvailabilityChecker
            title="AI Liver Fibrosis Risk"
            description="Liver Fibrosis Risk Assessment"
            mandatoryFields={liverMandatoryFields}
            optionalFields={liverOptionalFields}
            enabled={getEnabledState('liver')}
            onToggle={() => toggleDiseaseEnabled('liver')}
          />

          {/* Prediabetes Risk */}
          <DiseaseAvailabilityChecker
            title="AI Prediabetes Risk"
            description="Prediabetes Risk Assessment"
            mandatoryFields={prediabetesMandatoryFields}
            optionalFields={prediabetesOptionalFields}
            enabled={getEnabledState('prediabetes')}
            onToggle={() => toggleDiseaseEnabled('prediabetes')}
          />

          {/* COPD Risk */}
          <DiseaseAvailabilityChecker
            title="AI COPD Risk"
            description="Chronic Obstructive Pulmonary Disease Risk Assessment"
            mandatoryFields={copdMandatoryFields}
            optionalFields={[]}
            enabled={getEnabledState('copd')}
            onToggle={() => toggleDiseaseEnabled('copd')}
          />

          {/* CKD Risk */}
          <DiseaseAvailabilityChecker
            title="AI CKD Risk"
            description="Chronic Kidney Disease Risk Assessment"
            mandatoryFields={ckdMandatoryFields}
            optionalFields={[]}
            enabled={getEnabledState('ckd')}
            onToggle={() => toggleDiseaseEnabled('ckd')}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default DataAvailabilitySection;
