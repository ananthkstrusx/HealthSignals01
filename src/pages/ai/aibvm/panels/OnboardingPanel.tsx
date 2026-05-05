import { Users } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ParticipantOnboardingNode } from '@/components/aibvm/ParticipantOnboardingNode';

export function OnboardingPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Participant Onboarding"
        subtitle="Register and manage study participants for biomarker validation. Collect demographic data, assign participant IDs, and track enrollment status."
        icon={Users}
        gradient="blue"
      />
      <ParticipantOnboardingNode />
    </div>
  );
}
