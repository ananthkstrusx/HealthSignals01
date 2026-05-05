import { BarChart3 } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGAdvancedMetrics } from '@/components/ai-ecg/ECGComponents';

export function AdvancedMetricsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Advanced ECG Metrics"
        subtitle="Deep dive into comprehensive ECG measurements including HRV analysis, QT intervals, PR segments, and multi-lead correlation metrics."
        icon={BarChart3}
        gradient="orange"
      />
      <ECGAdvancedMetrics />
    </div>
  );
}
