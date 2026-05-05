import { FileText } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ScanResults } from '@/components/multi-scan/ScanResults';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

export function ResultsPanel() {
  const { userId, isLoading } = useMultiScanPanels();

  if (isLoading) {
    return <LoadingState message="Loading results..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Scan Results"
        subtitle="Review comprehensive biomarker analysis results. Export reports and track trends across multiple scans."
        icon={FileText}
        gradient="orange"
      />

      {userId && <ScanResults userId={userId} />}
    </div>
  );
}
