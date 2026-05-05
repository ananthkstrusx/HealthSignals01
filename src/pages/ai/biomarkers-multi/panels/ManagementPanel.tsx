import { Users } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ParticipantManagement } from '@/components/multi-scan/ParticipantManagement';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function ManagementPanel() {
  const { userId, isLoading } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading participant management..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Participant Management"
        subtitle="View and manage all registered participants. Track scan history, update profiles, and monitor study progress."
        icon={Users}
        gradient="purple"
      />

      {userId && <ParticipantManagement userId={userId} />}
    </div>
  );
}
