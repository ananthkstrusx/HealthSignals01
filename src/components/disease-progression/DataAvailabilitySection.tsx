
import React from 'react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import DiseaseAvailabilityChecker from '@/components/disease-progression/DiseaseAvailabilityChecker';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { CVDRiskData } from '@/hooks/disease-progression/useCVDDataAvailability';
import { LiverRiskData } from '@/hooks/disease-progression/useLiverDataAvailability';
import { PrediabetesRiskData } from '@/hooks/disease-progression/usePrediabetesDataAvailability';
import { FieldAvailability } from '@/hooks/disease-progression/types';
import { useAuth } from '@/contexts/AuthContext';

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
  persistCVDData?: (data: CVDRiskData) => Promise<{success: boolean, message?: string}>;
  persistLiverData?: (data: LiverRiskData) => Promise<{success: boolean, message?: string}>;
  persistPrediabetesData?: (data: PrediabetesRiskData) => Promise<{success: boolean, message?: string}>;
  testConnection?: (diseaseType: keyof DiseaseProgressionSettings) => Promise<void>;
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
  toggleDiseaseEnabled,
  persistCVDData,
  persistLiverData,
  persistPrediabetesData,
  testConnection
}) => {
  const { user } = useAuth();

  // Type guard for DiseaseTypeSettings to ensure type safety
  const getEnabledState = (diseaseKey: keyof DiseaseProgressionSettings): boolean => {
    const setting = settings[diseaseKey];
    return typeof setting === 'object' && setting !== null && 'enabled' in setting ? 
      !!setting.enabled : false;
  };

  // Enhanced CVD data persistence with proper user_id handling
  const handleCVDDataPersist = async () => {
    if (!persistCVDData || !user?.id) {
      console.error('CVD data persistence not available or user not authenticated');
      return { success: false, message: 'User not authenticated or CVD persistence not available' };
    }

    try {
      const defaultData: CVDRiskData = {
        age: 40,
        gender: 'male',
        height: 170,
        weight: 70,
        bmi: 24.2,
        diastolic_bp: 80,
        systolic_bp: 120,
        heart_rate: 72,
        physical_activity: 'Moderate',
        smoking: false,
        chewing_tobacco: false,
        diet: 'Mixed',
        alcohol: 'No',
        diabetes_mellitus: false,
        hypertension: false,
        dyslipidemia: false,
        family_history_heart_disease: false,
        previous_heart_disease: false
      };

      console.log('Persisting CVD data for user:', user.id);
      const result = await persistCVDData(defaultData);
      console.log('CVD persistence result:', result);
      return result;
    } catch (error) {
      console.error('Error in CVD data persistence:', error);
      return { success: false, message: 'Failed to persist CVD data' };
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Availability</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-sm text-muted-foreground mb-4">
          Check which disease progression models can be enabled based on available data. Values shown next to field names represent your current data.
        </p>

        <div className="space-y-6">
          {/* CVD Risk */}
          <DiseaseAvailabilityChecker
            title="AI CVD Risk"
            description="Cardiovascular Disease Risk Assessment"
            mandatoryFields={cvdMandatoryFields}
            optionalFields={cvdOptionalFields}
            enabled={getEnabledState('cvd')}
            onToggle={() => {
              console.log('CVD toggle clicked, current state:', getEnabledState('cvd'));
              toggleDiseaseEnabled('cvd');
            }}
            onTestConnection={testConnection ? () => testConnection('cvd') : undefined}
            persistData={handleCVDDataPersist}
          />

          {/* Liver Risk */}
          <DiseaseAvailabilityChecker
            title="AI Liver Fibrosis Risk"
            description="Liver Fibrosis Risk Assessment"
            mandatoryFields={liverMandatoryFields}
            optionalFields={liverOptionalFields}
            enabled={getEnabledState('liver')}
            onToggle={() => toggleDiseaseEnabled('liver')}
            onTestConnection={testConnection ? () => testConnection('liver') : undefined}
            persistData={persistLiverData ? () => {
              if (persistLiverData) {
                // Updated default data for Liver with correct boolean types and user_id
                const defaultData: LiverRiskData = {
                  user_id: user?.id || 'default-user-id',
                  age: 40,
                  gender: 'Male',
                  height: 170,
                  weight: 70,
                  bmi: 24.2,
                  diabetes_mellitus: false,
                  dyslipidemia: false,
                  hypertension: false,
                  fatty_liver_disease: false,
                  liver_disease_history: false,
                  alcohol_consumption: 'No',
                  alt: 35,
                  ast: 32,
                  alkaline_phosphatase: 85,
                  total_bilirubin: 1.0,
                  albumin: 4.0,
                  total_protein: 7.0,
                  total_cholesterol: 200,
                  ldl_cholesterol: 120,
                  platelet_count: 250
                };
                return persistLiverData(defaultData);
              }
              return Promise.resolve({success: false});
            } : undefined}
          />

          {/* Prediabetes Risk */}
          <DiseaseAvailabilityChecker
            title="AI Prediabetes Risk"
            description="Prediabetes Risk Assessment"
            mandatoryFields={prediabetesMandatoryFields}
            optionalFields={prediabetesOptionalFields}
            enabled={getEnabledState('prediabetes')}
            onToggle={() => toggleDiseaseEnabled('prediabetes')}
            onTestConnection={testConnection ? () => testConnection('prediabetes') : undefined}
            persistData={persistPrediabetesData ? () => {
              if (persistPrediabetesData) {
                // Complete default data for Prediabetes with correct API field mapping
                const defaultData: PrediabetesRiskData = {
                  age: 40,
                  gender: 'Male',
                  height: 170,
                  weight: 70,
                  bmi: 24.2,
                  alcohol: 'No',
                  history: 'No', // family_history_diabetes mapped to 'history'
                  dyslipidaemia: 'No',
                  hypertension: 'No',
                  medical_history: 'No', // past_medical_history mapped to 'medical_history'
                  symptoms: 'No',
                  diet: 'Mixed',
                  change_in_weight: 'decreased_lesser_5/same', // weight_change mapped to 'change_in_weight'
                  waist: 85, // waist_circumference mapped to 'waist'
                  physical_activity: 'Moderate'
                };
                return persistPrediabetesData(defaultData);
              }
              return Promise.resolve({success: false});
            } : undefined}
          />

          {/* COPD Risk */}
          <DiseaseAvailabilityChecker
            title="AI COPD Risk"
            description="Chronic Obstructive Pulmonary Disease Risk Assessment"
            mandatoryFields={copdMandatoryFields}
            optionalFields={[]}
            enabled={getEnabledState('copd')}
            onToggle={() => toggleDiseaseEnabled('copd')}
            onTestConnection={testConnection ? () => testConnection('copd') : undefined}
          />

          {/* CKD Risk */}
          <DiseaseAvailabilityChecker
            title="AI CKD Risk"
            description="Chronic Kidney Disease Risk Assessment"
            mandatoryFields={ckdMandatoryFields}
            optionalFields={[]}
            enabled={getEnabledState('ckd')}
            onToggle={() => toggleDiseaseEnabled('ckd')}
            onTestConnection={testConnection ? () => testConnection('ckd') : undefined}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default DataAvailabilitySection;
