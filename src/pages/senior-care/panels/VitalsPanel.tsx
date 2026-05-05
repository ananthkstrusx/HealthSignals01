import { Heart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';

export function VitalsPanel() {
  const { userId } = useSeniorCarePanels();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-primary" />
          Vitals Dashboard
        </CardTitle>
        <CardDescription>Results now sourced from AcuVital One scans.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">Complete a scan to view vital signs results.</p>
      </CardContent>
    </Card>
  );
}
