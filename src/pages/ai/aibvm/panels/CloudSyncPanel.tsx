import { Cloud } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { CloudSyncNode } from '@/components/aibvm/CloudSyncNode';

export function CloudSyncPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Cloud Synchronization"
        subtitle="Manage cloud sync status for validation data. Monitor sync progress, resolve conflicts, and ensure data consistency across environments."
        icon={Cloud}
        gradient="cyan"
      />
      <CloudSyncNode />
    </div>
  );
}
