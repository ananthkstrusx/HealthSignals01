/**
 * AcuVital AI Reasoning Trace Component
 * 
 * Expandable panel for Physicians showing:
 * - Step-by-step analysis logic
 * - Reference ranges used
 * - Pattern detection methodology
 * - Cross-correlation evidence
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ChevronDown, 
  ChevronUp, 
  GitBranch, 
  Search, 
  Scale,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReasoningStep {
  step: number;
  action: string;
  description: string;
  result?: string;
}

interface ReferenceRange {
  vital: string;
  normalRange: string;
  patientValue: string;
  status: 'normal' | 'elevated' | 'low';
}

interface PatternDetected {
  pattern: string;
  confidence: number;
  evidence: string;
}

interface CorrelationEvidence {
  vitals: string[];
  coefficient: number;
  interpretation: string;
  clinicalSignificance: string;
}

interface ReasoningTraceData {
  steps: ReasoningStep[];
  referenceRanges: ReferenceRange[];
  patternsDetected: PatternDetected[];
  correlationEvidence: CorrelationEvidence[];
}

interface AcuVitalReasoningTraceProps {
  data: ReasoningTraceData;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

function getStatusColor(status: 'normal' | 'elevated' | 'low'): string {
  switch (status) {
    case 'elevated':
      return 'text-amber-600';
    case 'low':
      return 'text-blue-600';
    default:
      return 'text-green-600';
  }
}

export function AcuVitalReasoningTrace({ 
  data, 
  isOpen = false, 
  onOpenChange,
  className 
}: AcuVitalReasoningTraceProps) {
  const [open, setOpen] = React.useState(isOpen);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    onOpenChange?.(newOpen);
  };

  return (
    <Card className={cn("border-united-gold/20", className)}>
      <Collapsible open={open} onOpenChange={handleOpenChange}>
        <CollapsibleTrigger asChild>
          <CardHeader className="pb-2 cursor-pointer hover:bg-muted/30 transition-colors">
            <CardTitle className="text-sm font-medium text-united-navy flex items-center justify-between">
              <span className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-united-gold" />
                Reasoning Trace
              </span>
              {open ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="space-y-4 pt-0">
            {/* Analysis Steps */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-united-navy flex items-center gap-2">
                <Layers className="h-3.5 w-3.5" />
                Analysis Steps
              </h5>
              <div className="space-y-2">
                {data.steps.map((step) => (
                  <div
                    key={step.step}
                    className="flex items-start gap-2 p-2 rounded bg-muted/30"
                  >
                    <Badge variant="outline" className="text-xs shrink-0">
                      {step.step}
                    </Badge>
                    <div className="flex-1">
                      <p className="text-xs font-medium">{step.action}</p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                      {step.result && (
                        <p className="text-xs text-united-gold mt-1 flex items-center gap-1">
                          <ArrowRight className="h-3 w-3" />
                          {step.result}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reference Ranges */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-united-navy flex items-center gap-2">
                <Scale className="h-3.5 w-3.5" />
                Reference Ranges Used
              </h5>
              <div className="grid gap-1">
                {data.referenceRanges.map((range, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded bg-muted/20 text-xs"
                  >
                    <span className="font-medium">{range.vital}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{range.normalRange}</span>
                      <span className={getStatusColor(range.status)}>
                        {range.patientValue}
                      </span>
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "text-xs capitalize",
                          range.status === 'normal' && "border-green-200 text-green-700",
                          range.status === 'elevated' && "border-amber-200 text-amber-700",
                          range.status === 'low' && "border-blue-200 text-blue-700"
                        )}
                      >
                        {range.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Patterns Detected */}
            {data.patternsDetected.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-united-navy flex items-center gap-2">
                  <Search className="h-3.5 w-3.5" />
                  Patterns Detected
                </h5>
                <div className="space-y-2">
                  {data.patternsDetected.map((pattern, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded border border-muted bg-muted/10"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium">{pattern.pattern}</span>
                        <Badge variant="secondary" className="text-xs">
                          {Math.round(pattern.confidence * 100)}% conf.
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{pattern.evidence}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Correlation Evidence */}
            {data.correlationEvidence.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-united-navy flex items-center gap-2">
                  <GitBranch className="h-3.5 w-3.5" />
                  Correlation Evidence
                </h5>
                <div className="space-y-2">
                  {data.correlationEvidence.map((corr, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded border border-united-gold/20 bg-united-gold/5"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium">
                          {corr.vitals.join(' ↔ ')}
                        </span>
                        <Badge 
                          variant="outline" 
                          className="text-xs border-united-gold text-united-navy"
                        >
                          r = {corr.coefficient.toFixed(2)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{corr.interpretation}</p>
                      <p className="text-xs text-united-navy mt-1">
                        <strong>Clinical Significance:</strong> {corr.clinicalSignificance}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

export default AcuVitalReasoningTrace;
