import { Cloud } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { CloudSyncManager } from '@/components/multi-scan/CloudSyncManager';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function CloudSyncPanel() {
  const { userId, isLoading } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading cloud sync..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Cloud Sync Manager"
        subtitle="Synchronize scan data across devices and locations. Manage backup settings and ensure data integrity for research studies."
        icon={Cloud}
        gradient="cyan"
      />

      {userId && <CloudSyncManager userId={userId} />}
    </div>
  );
}
