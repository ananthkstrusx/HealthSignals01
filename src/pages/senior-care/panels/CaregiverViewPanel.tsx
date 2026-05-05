import { Stethoscope } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { CaregiverViewDashboard } from '@/components/senior-care/caregiver-view/CaregiverViewDashboard';

export function CaregiverViewPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Caregiver Dashboard"
        subtitle="Comprehensive patient management for physicians. Access health intelligence insights, review health trends, and coordinate care with the medical team."
        icon={Stethoscope}
        gradient="blue"
      />
      <CaregiverViewDashboard />
    </div>
  );
}
