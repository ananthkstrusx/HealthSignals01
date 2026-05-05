/**
 * AcuVital AI Explainability Component
 * 
 * Shows transparency information for AI interpretations:
 * - Input vitals used
 * - Time window analyzed
 * - Model version
 * - Confidence indicator
 * - "Why this was flagged" explanation
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Eye, 
  Clock, 
  Cpu, 
  BarChart3, 
  AlertCircle,
  CheckCircle,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ExplainabilityData {
  inputVitals: string[];
  timeWindowStart: string;
  timeWindowEnd: string;
  readingsCount: number;
  modelVersion: string;
  confidenceScore: number;
  flaggedReasons?: string[];
}

interface AcuVitalAIExplainabilityProps {
  data: ExplainabilityData;
  className?: string;
}

function getConfidenceColor(score: number): string {
  if (score >= 0.8) return 'text-green-600';
  if (score >= 0.5) return 'text-amber-600';
  return 'text-red-600';
}

function getConfidenceLabel(score: number): string {
  if (score >= 0.8) return 'High';
  if (score >= 0.5) return 'Medium';
  return 'Low';
}

export function AcuVitalAIExplainability({ data, className }: AcuVitalAIExplainabilityProps) {
  const timeWindow = `${new Date(data.timeWindowStart).toLocaleDateString()} - ${new Date(data.timeWindowEnd).toLocaleDateString()}`;

  return (
    <Card className={cn("border-united-gold/20 bg-muted/20", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-united-navy flex items-center gap-2">
          <Eye className="h-4 w-4 text-united-gold" />
          AI Transparency
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Input Vitals */}
        <div className="flex items-start gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-medium text-foreground">Input Vitals Used</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {data.inputVitals.map((vital, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {vital}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Time Window */}
        <div className="flex items-start gap-2">
          <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-medium text-foreground">Analysis Window</p>
            <p className="text-xs text-muted-foreground">{timeWindow}</p>
            <p className="text-xs text-muted-foreground">{data.readingsCount} readings analyzed</p>
          </div>
        </div>

        {/* Model Version */}
        <div className="flex items-start gap-2">
          <Cpu className="h-4 w-4 text-muted-foreground mt-0.5" />
          <div className="flex-1">
            <p className="text-xs font-medium text-foreground">Model</p>
            <p className="text-xs text-muted-foreground font-mono">{data.modelVersion}</p>
          </div>
        </div>

        {/* Confidence Indicator */}
        <div className="flex items-start gap-2">
          {data.confidenceScore >= 0.5 ? (
            <CheckCircle className={cn("h-4 w-4 mt-0.5", getConfidenceColor(data.confidenceScore))} />
          ) : (
            <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5" />
          )}
          <div className="flex-1">
            <p className="text-xs font-medium text-foreground">Confidence</p>
            <div className="flex items-center gap-2">
              <span className={cn("text-xs font-medium", getConfidenceColor(data.confidenceScore))}>
                {getConfidenceLabel(data.confidenceScore)} ({Math.round(data.confidenceScore * 100)}%)
              </span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all",
                    data.confidenceScore >= 0.8 
                      ? "bg-green-500"
                      : data.confidenceScore >= 0.5 
                        ? "bg-amber-500" 
                        : "bg-red-500"
                  )}
                  style={{ width: `${data.confidenceScore * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Flagged Reasons */}
        {data.flaggedReasons && data.flaggedReasons.length > 0 && (
          <div className="flex items-start gap-2 pt-2 border-t border-muted">
            <Info className="h-4 w-4 text-amber-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs font-medium text-foreground">Why This Was Flagged</p>
              <ul className="mt-1 space-y-1">
                {data.flaggedReasons.map((reason, idx) => (
                  <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-amber-500">•</span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AcuVitalAIExplainability;
