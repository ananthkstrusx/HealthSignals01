import { Syringe } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { NurseViewDashboard } from '@/components/senior-care/nurse-view/NurseViewDashboard';

export function NurseViewPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Nurse Dashboard"
        subtitle="Patient care coordination for nursing staff. Track vitals, manage medications, coordinate with care team, and document care activities."
        icon={Syringe}
        gradient="green"
      />
      <NurseViewDashboard />
    </div>
  );
}
