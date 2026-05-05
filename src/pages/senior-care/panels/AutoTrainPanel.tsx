import { Zap } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { AutoIterativeTrainingPanel } from '@/components/ai-biomarkers/ml-training/AutoIterativeTrainingPanel';

export function AutoTrainPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Auto-Train Pipeline"
        subtitle="Automated iterative model training for continuous improvement. Configure training schedules, validation thresholds, and deployment criteria."
        icon={Zap}
        gradient="yellow"
      />
      <AutoIterativeTrainingPanel />
    </div>
  );
}
