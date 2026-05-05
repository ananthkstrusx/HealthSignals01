import { Activity } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { BloodPressureValidationNode } from '@/components/aibvm/BloodPressureValidationNode';
import { BiomarkerValidationNode } from '@/components/aibvm/BiomarkerValidationNode';
import { BIOMARKER_CONFIGS } from '@/components/aibvm/biomarkerConfigs';

export function BVValidationsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Biomarker & Vital Sign Validations"
        subtitle="Comprehensive validation of blood pressure, heart rate, respiration rate, oxygen saturation, hemoglobin, HbA1c, glucose, cholesterol, and bilirubin against reference standards."
        icon={Activity}
        gradient="purple"
      />
      <BloodPressureValidationNode />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.heart_rate} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.respiration_rate} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.oxygen_saturation} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.hemoglobin} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.hba1c} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.blood_glucose} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.total_cholesterol} />
      <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.bilirubin} />
    </div>
  );
}
