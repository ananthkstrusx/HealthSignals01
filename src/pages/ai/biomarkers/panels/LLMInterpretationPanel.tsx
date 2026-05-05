import { Bot, MessageSquare, Wand2, Settings } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import LLMFineTuningPanel from '@/components/ai-biomarkers/LLMFineTuningPanel';

export function LLMInterpretationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="LLM Interpretation & Fine-tuning"
        subtitle="Configure and fine-tune large language models for medical interpretation, clinical report generation, and patient communication."
        icon={Bot}
        gradient="purple"
      />

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge variant="outline" className="gap-1 border-purple-500 text-purple-600">
          <Bot className="h-3 w-3" />
          GPT-4 Medical
        </Badge>
        <Badge variant="outline" className="gap-1 border-blue-500 text-blue-600">
          <Wand2 className="h-3 w-3" />
          Fine-tuned
        </Badge>
        <Badge variant="outline" className="gap-1 border-green-500 text-green-600">
          <MessageSquare className="h-3 w-3" />
          HIPAA Compliant
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Bot className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Base Model</p>
                <p className="font-semibold">GPT-4 Turbo</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Settings className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Temperature</p>
                <p className="font-semibold">0.3</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <MessageSquare className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Training Pairs</p>
                <p className="font-semibold">12.4K</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <LLMFineTuningPanel />
    </div>
  );
}
