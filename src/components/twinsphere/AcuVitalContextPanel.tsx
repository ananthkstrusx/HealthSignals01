/**
 * AcuVitalContextPanel Component
 * Explains AcuVital One AI interpretation confidence relationship with longitudinal context
 * Explicitly states models are NOT updated in real-time
 */

import { Brain, ArrowRight, Calendar, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

type ContextState = 'initializing' | 'building' | 'maturing' | 'mature';

interface AcuVitalContextPanelProps {
  currentContext?: ContextState;
  className?: string;
}

const getContextConfig = (state: ContextState) => {
  switch (state) {
    case 'mature':
      return {
        label: 'Mature',
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-500/10',
      };
    case 'maturing':
      return {
        label: 'Maturing',
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-500/10',
      };
    case 'building':
      return {
        label: 'Building',
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-500/10',
      };
    default:
      return {
        label: 'Initializing',
        color: 'text-muted-foreground',
        bgColor: 'bg-muted/30',
      };
  }
};

const contextFactors = [
  {
    icon: Calendar,
    label: 'More observations',
    result: 'Better context',
  },
  {
    icon: Clock,
    label: 'Longer history',
    result: 'Stronger baseline',
  },
  {
    icon: CheckCircle2,
    label: 'Consistent data',
    result: 'Higher confidence',
  },
];

export const AcuVitalContextPanel = ({
  currentContext = 'building',
  className,
}: AcuVitalContextPanelProps) => {
  const config = getContextConfig(currentContext);

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            AcuVital One AI Context
          </CardTitle>
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            ℹ️ Info
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Explanation */}
        <p className="text-xs text-muted-foreground leading-relaxed">
          AcuVital One interpretation confidence improves as longitudinal context matures:
        </p>

        {/* Context Factors */}
        <div className="space-y-2">
          {contextFactors.map((factor, index) => (
            <div
              key={index}
              className="flex items-center gap-2 p-2 bg-muted/30 rounded-md"
            >
              <factor.icon className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="text-xs text-foreground">{factor.label}</span>
              <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground">{factor.result}</span>
            </div>
          ))}
        </div>

        {/* Important Disclaimer */}
        <Alert variant="default" className="bg-amber-500/5 border-amber-500/20">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
          <AlertDescription className="text-[11px] text-muted-foreground ml-2">
            <strong className="text-foreground">Important:</strong> AcuVital One models are{' '}
            <strong className="text-foreground">NOT</strong> updated in real-time. Confidence 
            reflects data accumulation only.
          </AlertDescription>
        </Alert>

        {/* Current Context State */}
        <div className="pt-2 border-t border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Current Context:</span>
            <Badge
              variant="secondary"
              className={cn("text-xs", config.color, config.bgColor)}
            >
              {config.label}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AcuVitalContextPanel;
