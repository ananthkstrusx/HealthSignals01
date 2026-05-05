import { Globe } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { TwinSphereLayout } from '@/pages/ai/twinsphere/layouts/TwinSphereLayout';

export function TwinSpherePanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Forecura TwinSphere™"
        subtitle="Patient-specific physiological modeling and predictive analytics. View digital twin, risk predictions, and AI-generated insights for comprehensive care planning."
        icon={Globe}
        gradient="purple"
      />
      
      <TwinSphereLayout />
    </div>
  );
}
