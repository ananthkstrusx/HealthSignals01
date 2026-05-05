import { History } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGLiveFeedResults } from '@/components/ai-ecg/ECGComponents';

export function LiveResultsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Live Feed Results"
        subtitle="View historical live feed analysis results. Track cardiac trends over time and monitor changes in heart rhythm patterns."
        icon={History}
        gradient="indigo"
      />
      <ECGLiveFeedResults />
    </div>
  );
}
