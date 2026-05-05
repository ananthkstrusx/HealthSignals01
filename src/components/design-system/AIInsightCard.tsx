import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, AlertTriangle, Info, ChevronRight, ExternalLink } from 'lucide-react';

export type InsightSeverity = 'info' | 'attention' | 'urgent';

export interface AIInsightCardProps {
  title: string;
  insight: string;
  action?: string;
  severity?: InsightSeverity;
  onLearnMore?: () => void;
  learnMoreUrl?: string;
  className?: string;
  compact?: boolean;
}

const severityConfig: Record<
  InsightSeverity,
  { icon: React.ElementType; bgClass: string; borderClass: string; iconClass: string }
> = {
  info: {
    icon: Info,
    bgClass: 'bg-ai-muted',
    borderClass: 'border-l-ai',
    iconClass: 'text-ai',
  },
  attention: {
    icon: AlertTriangle,
    bgClass: 'bg-warning/5',
    borderClass: 'border-l-warning',
    iconClass: 'text-warning',
  },
  urgent: {
    icon: AlertTriangle,
    bgClass: 'bg-destructive/5',
    borderClass: 'border-l-destructive',
    iconClass: 'text-destructive',
  },
};

export function AIInsightCard({
  title,
  insight,
  action,
  severity = 'info',
  onLearnMore,
  learnMoreUrl,
  className,
  compact = false,
}: AIInsightCardProps) {
  const config = severityConfig[severity];
  const SeverityIcon = config.icon;

  return (
    <Card
      className={cn(
        'relative overflow-hidden border-l-4 transition-all duration-200',
        config.bgClass,
        config.borderClass,
        compact ? 'p-3' : 'p-4 sm:p-5',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        {/* AI Badge */}
        <div
          className={cn(
            'flex shrink-0 items-center justify-center rounded-lg',
            severity === 'info' ? 'bg-ai/10' : config.bgClass,
            compact ? 'h-8 w-8' : 'h-10 w-10'
          )}
        >
          <Sparkles className={cn('h-4 w-4 sm:h-5 sm:w-5', config.iconClass)} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Title */}
          <div className="flex items-center gap-2">
            <h4 className={cn('font-semibold text-foreground', compact ? 'text-sm' : 'text-base')}>
              {title}
            </h4>
            {severity !== 'info' && (
              <SeverityIcon className={cn('h-4 w-4 shrink-0', config.iconClass)} />
            )}
          </div>

          {/* Insight Text */}
          <p
            className={cn(
              'text-muted-foreground mt-1',
              compact ? 'text-xs' : 'text-sm'
            )}
          >
            {insight}
          </p>

          {/* Action Recommendation */}
          {action && (
            <div className="mt-3 p-2.5 rounded-md bg-background/50 border border-border/50">
              <p className="text-xs font-medium text-foreground">
                <span className="text-muted-foreground">Recommendation: </span>
                {action}
              </p>
            </div>
          )}

          {/* Learn More */}
          {(onLearnMore || learnMoreUrl) && (
            <div className="mt-3">
              {learnMoreUrl ? (
                <a
                  href={learnMoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ai hover:underline"
                >
                  Learn more
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLearnMore}
                  className="h-7 px-2 text-xs text-ai hover:text-ai hover:bg-ai/10"
                >
                  Learn more
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Screening Disclaimer */}
      <p className="mt-3 text-[10px] text-muted-foreground/70 italic">
        AI-generated insight for screening purposes only. Consult a healthcare professional for diagnosis.
      </p>
    </Card>
  );
}
