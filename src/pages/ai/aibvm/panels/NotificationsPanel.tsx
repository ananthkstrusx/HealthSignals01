import { Bell } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { AdminNotificationNode } from '@/components/aibvm/AdminNotificationNode';

export function NotificationsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Admin Alerts & Notifications"
        subtitle="Manage administrative alerts for validation events. Configure notification rules, review alert history, and set up escalation policies."
        icon={Bell}
        gradient="red"
      />
      <AdminNotificationNode />
    </div>
  );
}
