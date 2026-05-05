import { Users } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { FamilyViewDashboard } from '@/components/senior-care/family-view/FamilyViewDashboard';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';

export function FamilyViewPanel() {
  const { userName } = useSeniorCarePanels();

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Family View Dashboard"
        subtitle="Monitor your loved one's health status and receive important updates. Stay connected with their care team and track wellness trends."
        icon={Users}
        gradient="cyan"
      />
      <FamilyViewDashboard patientName={userName} />
    </div>
  );
}
