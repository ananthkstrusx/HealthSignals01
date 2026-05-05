import { Heart } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { EcgBiomarkerIntegrationHub } from '@/components/ai-ecg/biomarker-integration/EcgBiomarkerIntegrationHub';

export function BiomarkerIntegrationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Biomarker Integration"
        subtitle="Integrate ECG data with biomarker analysis for comprehensive cardiovascular health assessment. Correlate cardiac signals with metabolic indicators."
        icon={Heart}
        gradient="red"
      />
      <EcgBiomarkerIntegrationHub />
    </div>
  );
}
