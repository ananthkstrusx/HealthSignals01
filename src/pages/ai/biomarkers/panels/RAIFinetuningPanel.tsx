import { Target, Shield, Scale, Eye } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import RAIFineTuningPanel from '@/components/ai-biomarkers/rai-finetuning/RAIFineTuningPanel';

export function RAIFinetuningPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Responsible AI Fine-tuning"
        subtitle="Ethical AI model fine-tuning with fairness constraints, bias mitigation, and explainability guarantees for healthcare applications."
        icon={Shield}
        gradient="indigo"
      />

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge variant="outline" className="gap-1 border-indigo-500 text-indigo-600">
          <Scale className="h-3 w-3" />
          Fairness Metrics
        </Badge>
        <Badge variant="outline" className="gap-1 border-united-navy text-united-navy dark:text-united-gold-light">
          <Eye className="h-3 w-3" />
          Explainability
        </Badge>
        <Badge variant="outline" className="gap-1 border-blue-500 text-blue-600">
          <Shield className="h-3 w-3" />
          Bias Mitigation
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-900/30">
                <Scale className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Fairness Score</p>
                <p className="font-semibold">0.94</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Eye className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Explainability</p>
                <p className="font-semibold">High</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <Target className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bias Detected</p>
                <p className="font-semibold">None</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <RAIFineTuningPanel />
    </div>
  );
}
