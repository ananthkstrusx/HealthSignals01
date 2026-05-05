import { Microscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SyntheticDataMLTraining from '@/components/biomarkers/SyntheticDataMLTraining';

export function MLTrainingPanel() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Microscope className="h-5 w-5 text-primary" />
            ML Training Dashboard
          </CardTitle>
        </CardHeader>
      </Card>
      <SyntheticDataMLTraining />
    </div>
  );
}
