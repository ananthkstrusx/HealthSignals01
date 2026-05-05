import { Users } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { CareManagementAdmin } from '@/components/senior-care/admin/CareManagementAdmin';

export function AdminPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Admin Panel"
        subtitle="Administrative tools for senior care management. Manage staff assignments, configure care protocols, and oversee facility operations."
        icon={Users}
        gradient="purple"
      />
      <CareManagementAdmin />
    </div>
  );
}
