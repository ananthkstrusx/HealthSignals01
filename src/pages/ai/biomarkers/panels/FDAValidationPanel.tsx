import { Shield, FileCheck, ClipboardCheck, Award } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FDAValidationPanelComponent from '@/components/biomarkers/FDAValidationPanel';

export function FDAValidationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="FDA Validation & Compliance"
        subtitle="Regulatory validation framework for FDA 510(k) and De Novo submissions with clinical accuracy documentation and audit trails."
        icon={Shield}
        gradient="blue"
      />

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge variant="outline" className="gap-1 border-green-500 text-green-600">
          <FileCheck className="h-3 w-3" />
          510(k) Ready
        </Badge>
        <Badge variant="outline" className="gap-1 border-blue-500 text-blue-600">
          <ClipboardCheck className="h-3 w-3" />
          Clinical Validation
        </Badge>
        <Badge variant="outline" className="gap-1 border-purple-500 text-purple-600">
          <Award className="h-3 w-3" />
          ISO 13485
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card className="border-green-200 dark:border-green-800">
          <CardContent className="p-4 text-center">
            <FileCheck className="h-6 w-6 text-green-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-green-600">94.2%</p>
            <p className="text-xs text-muted-foreground">Clinical Accuracy</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 dark:border-blue-800">
          <CardContent className="p-4 text-center">
            <ClipboardCheck className="h-6 w-6 text-blue-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-blue-600">1,247</p>
            <p className="text-xs text-muted-foreground">Clinical Samples</p>
          </CardContent>
        </Card>
        <Card className="border-purple-200 dark:border-purple-800">
          <CardContent className="p-4 text-center">
            <Award className="h-6 w-6 text-purple-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-purple-600">6</p>
            <p className="text-xs text-muted-foreground">Biomarkers Validated</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 dark:border-amber-800">
          <CardContent className="p-4 text-center">
            <Shield className="h-6 w-6 text-amber-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-amber-600">100%</p>
            <p className="text-xs text-muted-foreground">Audit Compliance</p>
          </CardContent>
        </Card>
      </div>

      <FDAValidationPanelComponent />
    </div>
  );
}
