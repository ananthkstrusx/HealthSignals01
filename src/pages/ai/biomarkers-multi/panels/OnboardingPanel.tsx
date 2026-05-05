import { UserPlus } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ParticipantOnboarding } from '@/components/multi-scan/ParticipantOnboarding';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function OnboardingPanel() {
  const { userId, isLoading, fetchParticipants } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading onboarding..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Participant Onboarding"
        subtitle="Register new participants for multi-scan biomarker studies. Collect baseline information and consent before proceeding with scans."
        icon={UserPlus}
        gradient="green"
      />

      {userId && (
        <ParticipantOnboarding 
          userId={userId}
          onParticipantCreated={fetchParticipants}
        />
      )}
    </div>
  );
}
