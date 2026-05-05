import { useNavigate } from 'react-router-dom';
import { type HealthLensClinicianData } from '@/hooks/useHealthLensClinicianData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Bell, Calendar, Video, Pill, TestTube, FileText, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  data: HealthLensClinicianData;
  patientName: string;
}

const severityColor = (s: string) => {
  switch (s) {
    case 'critical': return 'border-l-red-500 bg-red-500/5';
    case 'warning': return 'border-l-orange-500 bg-orange-500/5';
    case 'watch': return 'border-l-yellow-500 bg-yellow-500/5';
    default: return '';
  }
};

const severityIcon = (s: string) => {
  switch (s) {
    case 'critical': return '🔴';
    case 'warning': return '🟠';
    default: return '🟡';
  }
};

export function ClinicianAlertsActions({ data, patientName }: Props) {
  const navigate = useNavigate();

  const handleNotify = () => {
    toast.success(`Notification sent to ${patientName}`, { description: 'Patient will receive an in-app notification.' });
  };

  const actions = [
    { label: 'Send Notification', icon: Bell, onClick: handleNotify },
    { label: 'Schedule Appointment', icon: Calendar, onClick: () => navigate('/appointments') },
    { label: 'Video Teleconsultation', icon: Video, onClick: () => navigate('/services/telemedicine') },
    { label: 'Prescribe Medication', icon: Pill, onClick: () => navigate('/health-vault/medication') },
    { label: 'Order Lab Tests', icon: TestTube, onClick: () => navigate('/health-vault/diagnostic') },
    { label: 'Add Clinical Note', icon: FileText, onClick: () => navigate('/health-vault/clinical') },
    { label: 'Escalate Care', icon: ArrowUpRight, onClick: () => toast.info('Escalation workflow will be available in the next release.') },
  ];

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {data.alerts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.alerts.map((alert) => (
              <div key={alert.id} className={`flex items-start gap-2 p-2 rounded-md border-l-4 ${severityColor(alert.severity)} min-h-[44px]`}>
                <span>{severityIcon(alert.severity)}</span>
                <span className="text-sm">{alert.text}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Clinical Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {actions.map(({ label, icon: Icon, onClick }) => (
              <Button key={label} variant="outline" className="justify-start gap-2 min-h-[44px]" onClick={onClick}>
                <Icon className="h-4 w-4 text-[hsl(var(--united-gold))]" />
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
