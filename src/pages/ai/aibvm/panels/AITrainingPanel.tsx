import { Brain, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { AITrainingMonitor } from '@/components/ai-training/AITrainingMonitor';

export function AITrainingPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="AI Training Monitor"
        subtitle="Monitor real-time ML training progress and LLM interpretation sessions. Track model accuracy, training epochs, and validation metrics."
        icon={Brain}
        gradient="purple"
      />
      
      <AITrainingMonitor />
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Real-time Training Integration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-500" />
                ML Biomarker Training
              </h4>
              <p className="text-sm text-muted-foreground mb-2">
                Automatically triggered when measurement data is added
              </p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Feature extraction from OD signals</li>
                <li>• Real-time accuracy tracking</li>
                <li>• Incremental learning with batch processing</li>
              </ul>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Brain className="h-4 w-4 text-purple-500" />
                LLM Interpretation
              </h4>
              <p className="text-sm text-muted-foreground mb-2">
                Triggered by lab linkage and comprehensive biomarker data
              </p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Biomarker interpretation examples</li>
                <li>• Clinical correlation training</li>
                <li>• Lab-biomarker linkage insights</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
