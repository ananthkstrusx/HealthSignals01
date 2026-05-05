/**
 * Executive Summary Tile
 * Non-technical one-page summary with GO/NO-GO verdict
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, XCircle, AlertTriangle, FileText, 
  ArrowRight, Clock, Hash
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ExecutiveSummary, VerdictLevel } from '@/types/syntheticImpactAnalyzer';
import { format } from 'date-fns';

interface ExecutiveSummaryTileProps {
  summary: ExecutiveSummary;
  onViewDetails?: () => void;
}

const VerdictBadge: React.FC<{ verdict: VerdictLevel }> = ({ verdict }) => {
  const config = {
    'GO': { 
      icon: CheckCircle2, 
      className: 'bg-green-100 text-green-800 border-green-300',
      label: 'GO - Ready for Deployment'
    },
    'CONDITIONAL': { 
      icon: AlertTriangle, 
      className: 'bg-amber-100 text-amber-800 border-amber-300',
      label: 'CONDITIONAL - Review Required'
    },
    'NO-GO': { 
      icon: XCircle, 
      className: 'bg-red-100 text-red-800 border-red-300',
      label: 'NO-GO - Deployment Blocked'
    },
  };

  const { icon: Icon, className, label } = config[verdict];

  return (
    <div className={cn(
      'flex items-center gap-3 p-4 rounded-lg border-2',
      className
    )}>
      <Icon className="h-8 w-8" />
      <div>
        <div className="text-xl font-bold">{label}</div>
        <div className="text-sm opacity-80">Synthetic Training Validation Result</div>
      </div>
    </div>
  );
};

const MetricCard: React.FC<{ 
  metric: { label: string; status: string; value: string; description: string } 
}> = ({ metric }) => {
  const statusConfig = {
    pass: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
    warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
    fail: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50 border-red-200' },
  };

  const config = statusConfig[metric.status as keyof typeof statusConfig] || statusConfig.pass;
  const Icon = config.icon;

  return (
    <Card className={cn('border', config.bg)}>
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <Icon className={cn('h-5 w-5 mt-0.5', config.color)} />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm truncate">{metric.label}</div>
            <div className={cn('text-lg font-bold', config.color)}>{metric.value}</div>
            <div className="text-xs text-muted-foreground line-clamp-2">{metric.description}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ExecutiveSummaryTile: React.FC<ExecutiveSummaryTileProps> = ({ 
  summary, 
  onViewDetails 
}) => {
  const { 
    verdict, 
    verdictReason, 
    syntheticProportion, 
    generatedAt, 
    traceabilityId,
    summaryMetrics,
    plainLanguageFindings 
  } = summary;

  return (
    <div className="space-y-4">
      {/* Header with verdict */}
      <VerdictBadge verdict={verdict} />

      {/* Reason */}
      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <div className="font-medium text-sm text-muted-foreground">Decision Rationale</div>
              <div className="text-foreground">{verdictReason}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary metrics grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <MetricCard metric={summaryMetrics.parameterStability} />
        <MetricCard metric={summaryMetrics.calibrationHealth} />
        <MetricCard metric={summaryMetrics.fairnessStatus} />
        <MetricCard metric={summaryMetrics.ablationProof} />
      </div>

      {/* Plain language findings */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Key Findings</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ul className="space-y-2">
            {plainLanguageFindings.map((finding, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm">
                <ArrowRight className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <span>{finding}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Metadata footer */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Hash className="h-3 w-3" />
          <span>{traceabilityId}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>{format(new Date(generatedAt), 'MMM d, yyyy h:mm a')}</span>
        </div>
        <Badge variant="outline" className="text-xs">
          {(syntheticProportion * 100).toFixed(0)}% Synthetic
        </Badge>
      </div>

      {/* Action button */}
      {onViewDetails && (
        <Button onClick={onViewDetails} className="w-full sm:w-auto">
          View Technical Report
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      )}
    </div>
  );
};

export default ExecutiveSummaryTile;
