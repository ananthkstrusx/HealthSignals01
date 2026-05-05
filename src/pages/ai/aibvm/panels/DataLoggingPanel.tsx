import { Shield } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { DataLoggingNode } from '@/components/aibvm/DataLoggingNode';

export function DataLoggingPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Data Logging & Audit Trail"
        subtitle="View comprehensive audit logs for all validation activities. Track data modifications, user actions, and system events for compliance."
        icon={Shield}
        gradient="orange"
      />
      <DataLoggingNode />
    </div>
  );
}
