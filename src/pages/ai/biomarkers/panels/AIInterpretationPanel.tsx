import { Sparkles, MessageSquare, Brain, FileText } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AIInterpretationTab } from '@/components/ai-biomarkers/AIInterpretationTab';

export function AIInterpretationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="AI Health Interpretation"
        subtitle="Get personalized AI-powered insights and explanations of your biomarker results with clinical context and actionable recommendations."
        icon={Sparkles}
        gradient="purple"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Brain className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Analysis Model</p>
              <p className="font-medium text-sm">GPT-4 Medical</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <MessageSquare className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Interpretation Mode</p>
              <p className="font-medium text-sm">Clinical Grade</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
              <FileText className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Report Format</p>
              <p className="font-medium text-sm">Patient Friendly</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <AIInterpretationTab />
    </div>
  );
}
