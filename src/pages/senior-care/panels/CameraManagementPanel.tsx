import { Camera } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { CameraDashboard } from '@/components/senior-care/CameraDashboard';

export function CameraManagementPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="External Camera Management"
        subtitle="Configure and manage external monitoring cameras. Set up motion detection, privacy zones, and integration with the Forecura Vytalynx pipeline."
        icon={Camera}
        gradient="orange"
      />
      <CameraDashboard />
    </div>
  );
}
