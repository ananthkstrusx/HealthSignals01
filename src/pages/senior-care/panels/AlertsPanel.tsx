import { Bell } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { RiskAlertEngine } from '@/components/senior-care/RiskAlertEngine';

export function AlertsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Risk Alert Engine"
        subtitle="Real-time health alerts and risk monitoring. Configure alert thresholds, review critical notifications, and manage escalation protocols."
        icon={Bell}
        gradient="red"
      />
      <RiskAlertEngine />
    </div>
  );
}
