import { Target } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { PerformanceMetricsDashboard } from '@/components/ai-ecg/performance/PerformanceMetricsDashboard';

export function PerformanceMetricsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Performance Metrics"
        subtitle="Monitor system performance, inference latency, and throughput metrics. Track model deployment health and optimize processing pipelines."
        icon={Target}
        gradient="cyan"
      />
      <PerformanceMetricsDashboard />
    </div>
  );
}
