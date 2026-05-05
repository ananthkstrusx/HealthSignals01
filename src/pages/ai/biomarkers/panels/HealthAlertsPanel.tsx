import { Bell, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';
import { HealthAlertsTab } from '@/components/ai-biomarkers/HealthAlertsTab';

export function HealthAlertsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Health Alerts & Notifications"
        subtitle="Stay informed with personalized health alerts based on your biomarker trends, threshold crossings, and AI-detected anomalies."
        icon={Bell}
        gradient="yellow"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="h-6 w-6 text-red-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-red-600">2</p>
            <p className="text-xs text-muted-foreground">Critical</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="p-4 text-center">
            <Bell className="h-6 w-6 text-amber-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-amber-600">5</p>
            <p className="text-xs text-muted-foreground">Warnings</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 dark:border-green-800">
          <CardContent className="p-4 text-center">
            <CheckCircle className="h-6 w-6 text-green-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-green-600">12</p>
            <p className="text-xs text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 dark:border-blue-800">
          <CardContent className="p-4 text-center">
            <Clock className="h-6 w-6 text-blue-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-blue-600">3</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
      </div>

      <HealthAlertsTab />
    </div>
  );
}
