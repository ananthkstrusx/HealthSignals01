import { Brain } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGMLTraining } from '@/components/ai-ecg/ECGComponents';

export function ECGMLTrainingPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="ML Training Dashboard"
        subtitle="Train and fine-tune ECG classification models. Configure training parameters, monitor progress, and optimize model performance for clinical accuracy."
        icon={Brain}
        gradient="purple"
      />
      <ECGMLTraining />
    </div>
  );
}
