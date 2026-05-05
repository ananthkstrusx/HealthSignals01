import { GitBranch } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGRealWorldValidation } from '@/components/ai-ecg/ECGComponents';

export function RealWorldValidationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Real-World Validation"
        subtitle="Validate ECG model performance against clinical data. Compare AI predictions with clinician diagnoses and track accuracy metrics."
        icon={GitBranch}
        gradient="green"
      />
      <ECGRealWorldValidation />
    </div>
  );
}
