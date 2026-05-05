import { HeartPulse } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { AcuVitalMultiScan } from '@/components/multi-scan/AcuVitalMultiScan';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function SpectraSenseScanPanel() {
  const { userId, isLoading } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading scanner..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="AcuVital One Scan"
        subtitle="Perform comprehensive biomarker analysis using AcuVital One rPPG technology. Capture facial video data for multi-modal health assessment."
        icon={HeartPulse}
        gradient="blue"
      />

      {userId && <AcuVitalMultiScan userId={userId} />}
    </div>
  );
}
