import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, Circle, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AgenticWorkflowVisualizationProps {
  progress: any;
  isGenerating: boolean;
}

const agentSteps = [
  { id: 'AccessControlAgent', label: 'Access Control' },
  { id: 'DataExtractorAgent', label: 'Data Extraction' },
  { id: 'SummarizerAgent', label: 'Summarization' },
  { id: 'FormatterAgent', label: 'Formatting' },
  { id: 'ValidatorAgent', label: 'Validation' },
  { id: 'NarrativeAgent', label: 'Narrative Generation' },
  { id: 'VisibilityAuthorizerAgent', label: 'Visibility Authorization' },
  { id: 'AuditLoggerAgent', label: 'Audit Logging' },
  { id: 'OutputDeliveryAgent', label: 'Output Delivery' },
];

export const AgenticWorkflowVisualization = ({ progress, isGenerating }: AgenticWorkflowVisualizationProps) => {
  const executionLog = progress?.executionLog || [];
  const currentAgent = progress?.agent || '';

  const getAgentStatus = (agentId: string) => {
    const log = executionLog.find((l: any) => l.agent === agentId);
    if (!log) {
      return agentId === currentAgent ? 'processing' : 'pending';
    }
    return log.success ? 'completed' : 'failed';
  };

  const completedSteps = executionLog.filter((l: any) => l.success).length;
  const progressPercent = (completedSteps / agentSteps.length) * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle>LangGraph Agent Workflow</CardTitle>
        <CardDescription>
          Real-time visualization of agent execution pipeline
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Overall Progress</span>
            <span className="font-medium">{Math.round(progressPercent)}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        <div className="space-y-3">
          {agentSteps.map((step, index) => {
            const status = getAgentStatus(step.id);
            const log = executionLog.find((l: any) => l.agent === step.id);

            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border transition-colors",
                  status === 'processing' && "bg-primary/10 border-primary",
                  status === 'completed' && "bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800",
                  status === 'failed' && "bg-destructive/10 border-destructive"
                )}
              >
                <div className="flex-shrink-0">
                  {status === 'completed' && <CheckCircle2 className="h-5 w-5 text-green-600" />}
                  {status === 'processing' && <Loader2 className="h-5 w-5 text-primary animate-spin" />}
                  {status === 'failed' && <AlertCircle className="h-5 w-5 text-destructive" />}
                  {status === 'pending' && <Circle className="h-5 w-5 text-muted-foreground" />}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className={cn(
                      "font-medium",
                      status === 'processing' && "text-primary",
                      status === 'completed' && "text-green-700 dark:text-green-400",
                      status === 'failed' && "text-destructive"
                    )}>
                      {step.label}
                    </span>
                    {log?.executionTime && (
                      <span className="text-xs text-muted-foreground">
                        {log.executionTime}ms
                      </span>
                    )}
                  </div>
                  {status === 'processing' && (
                    <p className="text-sm text-muted-foreground mt-1">Processing...</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {progress?.status && (
          <div className="text-center text-sm text-muted-foreground pt-4 border-t">
            {progress.status}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
