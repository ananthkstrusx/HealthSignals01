import { Heart } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { SeniorViewDashboard } from '@/components/senior-care/senior-view/SeniorViewDashboard';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';

export function SeniorViewPanel() {
  const { userName } = useSeniorCarePanels();

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Senior View Dashboard"
        subtitle="Comprehensive health overview powered by Forecura Vytalynx. Monitor vitals, biomarkers, cognitive health, and receive personalized AI-driven health insights."
        icon={Heart}
        gradient="blue"
      />
      <SeniorViewDashboard userName={userName} />
    </div>
  );
}
