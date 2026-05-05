import { Zap } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGModelEvaluation } from '@/components/ai-ecg/ECGComponents';

export function ModelEvaluationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Model Evaluation"
        subtitle="Evaluate ECG model performance metrics including sensitivity, specificity, and AUC scores. Compare model versions and track improvements."
        icon={Zap}
        gradient="yellow"
      />
      <ECGModelEvaluation />
    </div>
  );
}
