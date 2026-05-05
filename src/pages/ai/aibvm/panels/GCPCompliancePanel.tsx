import { FileCheck } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import GCPComplianceDashboard from '@/components/gcp-compliance/GCPComplianceDashboard';

export function GCPCompliancePanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="GCP Compliance Dashboard"
        subtitle="Good Clinical Practice compliance monitoring and documentation. Track regulatory requirements, audit readiness, and compliance metrics."
        icon={FileCheck}
        gradient="green"
      />
      <GCPComplianceDashboard />
    </div>
  );
}
