import { BarChart3 } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ValidationDashboardNode } from '@/components/aibvm/ValidationDashboardNode';

export function DashboardPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Validation Dashboard"
        subtitle="Comprehensive analytics dashboard showing validation metrics, accuracy trends, and quality indicators across all biomarker measurements."
        icon={BarChart3}
        gradient="blue"
      />
      <ValidationDashboardNode />
    </div>
  );
}
