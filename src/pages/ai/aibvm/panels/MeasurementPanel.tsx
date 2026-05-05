import { FlaskConical } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { MeasurementNode } from '@/components/aibvm/MeasurementNode';

export function MeasurementPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Measurement Capture"
        subtitle="Capture biomarker measurements using optical sensors. Record vital signs and spectral data for AI model training and validation."
        icon={FlaskConical}
        gradient="green"
      />
      <MeasurementNode />
    </div>
  );
}
