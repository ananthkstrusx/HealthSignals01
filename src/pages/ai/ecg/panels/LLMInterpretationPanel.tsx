import { Settings } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGLLMInterpretation } from '@/components/ai-ecg/ECGComponents';

export function LLMInterpretationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="LLM Interpretation"
        subtitle="Configure large language model interpretations for ECG analysis. Fine-tune clinical narrative generation and explanation quality."
        icon={Settings}
        gradient="indigo"
      />
      <ECGLLMInterpretation />
    </div>
  );
}
