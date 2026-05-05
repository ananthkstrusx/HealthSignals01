import { Signal } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { VFSQIDashboard } from '@/components/acuvital/sqi/VFSQIDashboard';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function VFSQIPanel() {
  const { isLoading } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading VF-SQI dashboard..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="VitalFusion Signal Quality Index"
        subtitle="Monitor signal quality metrics across all scans. Analyze data integrity and optimize capture settings for research-grade results."
        icon={Signal}
        gradient="red"
      />

      <VFSQIDashboard />
    </div>
  );
}
