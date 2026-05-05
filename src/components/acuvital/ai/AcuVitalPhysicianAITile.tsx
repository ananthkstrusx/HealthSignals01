/**
 * AcuVital Physician AI Interpretation Tile
 * 
 * For physicians: Clinical terminology, trend deltas, cross-correlations
 * Decision support only - never auto-triggers treatment
 * 
 * United Airlines themed: Navy/Gold/Blue
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Brain, 
  AlertTriangle,
  TrendingUp, 
  TrendingDown, 
  Minus, 
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  Info,
  GitBranch,
  Clock,
  Stethoscope,
} from 'lucide-react';
import { useAcuVitalAIInterpretation, type PhysicianAIInterpretation } from '@/hooks/acuvital/useAcuVitalAIInterpretation';
import { cn } from '@/lib/utils';

interface AcuVitalPhysicianAITileProps {
  patientId: string;
  vitalsData?: Record<string, unknown>;
  className?: string;
  onDismissAnomaly?: (index: number) => void;
  onAcknowledgeAnomaly?: (index: number) => void;
}

// Severity badge color
function getSeverityColor(severity: 'low' | 'medium' | 'high'): string {
  switch (severity) {
    case 'high':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'medium':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-blue-100 text-blue-800 border-blue-200';
  }
}

// Confidence color based on value
function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.8) return 'text-green-600';
  if (confidence >= 0.5) return 'text-amber-600';
  return 'text-red-600';
}

export function AcuVitalPhysicianAITile({ 
  patientId, 
  vitalsData, 
  className,
  onDismissAnomaly,
  onAcknowledgeAnomaly,
}: AcuVitalPhysicianAITileProps) {
  const [isEnabled, setIsEnabled] = useState(true);
  const [showReasoningTrace, setShowReasoningTrace] = useState(false);
  const [dismissedAnomalies, setDismissedAnomalies] = useState<Set<number>>(new Set());
  
  const {
    interpretation,
    isLoading,
    error,
    accessDenied,
    denialReason,
    fetchInterpretation,
    clearInterpretation,
  } = useAcuVitalAIInterpretation(patientId, 'physician');

  // Type guard for physician interpretation
  const physicianInterpretation = interpretation as PhysicianAIInterpretation | null;

  const handleToggle = (enabled: boolean) => {
    setIsEnabled(enabled);
    if (!enabled) {
      clearInterpretation();
    }
  };

  const handleGenerate = async () => {
    if (!vitalsData) {
      // Use demo data if no vitals provided
      const demoData = {
        heartRate: { current: 84, previous: 72, delta: 12 },
        spo2: { current: 96, previous: 98, delta: -2 },
        bloodPressure: { systolic: 128, diastolic: 82 },
        hrv: { sdnn: 42, rmssd: 38 },
        respiratoryRate: 18,
        readingsCount: 14,
      };
      await fetchInterpretation(demoData);
    } else {
      await fetchInterpretation(vitalsData);
    }
  };

  const handleDismissAnomaly = (index: number) => {
    setDismissedAnomalies(prev => new Set([...prev, index]));
    onDismissAnomaly?.(index);
  };

  const handleAcknowledgeAnomaly = (index: number) => {
    onAcknowledgeAnomaly?.(index);
  };

  if (!isEnabled) {
    return (
      <Card className={cn("border-muted bg-muted/20", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-united-navy flex items-center gap-2 text-base">
              <Brain className="h-5 w-5 text-muted-foreground" />
              Clinical AI Analysis
            </CardTitle>
            <Switch checked={isEnabled} onCheckedChange={handleToggle} />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Clinical AI analysis is disabled. Toggle to enable decision support.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (accessDenied) {
    return (
      <Card className={cn("border-amber-200 bg-amber-50/50", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-united-navy flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            AI Analysis Unavailable
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-amber-800">{denialReason}</p>
          <p className="text-xs text-muted-foreground mt-2">
            Patient consent may be required for AI interpretation access.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-united-gold/30 bg-white dark:bg-card", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2 text-base">
            <Brain className="h-5 w-5 text-united-gold" />
            Clinical AI Analysis
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleGenerate}
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </Button>
            <Switch checked={isEnabled} onCheckedChange={handleToggle} />
          </div>
        </div>
        <CardDescription className="text-xs">
          Decision support only. Does not replace clinical judgment.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Disclaimer */}
        <Alert className="border-united-navy/20 bg-united-navy/5">
          <Stethoscope className="h-4 w-4 text-united-navy" />
          <AlertDescription className="text-xs">
            Clinical decision support only. AI does not replace clinical judgment. 
            Verify all findings independently.
          </AlertDescription>
        </Alert>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-united-gold" />
              <span className="text-sm text-muted-foreground">Analyzing clinical data...</span>
            </div>
          </div>
        )}

        {!isLoading && !physicianInterpretation && !error && (
          <div className="flex flex-col items-center justify-center py-6 gap-3">
            <Brain className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground text-center">
              No clinical analysis available.
            </p>
            <Button onClick={handleGenerate} variant="outline" size="sm">
              Generate Clinical Analysis
            </Button>
          </div>
        )}

        {physicianInterpretation && !isLoading && (
          <>
            {/* Flagged Anomalies - Most prominent */}
            {physicianInterpretation.flaggedAnomalies && 
             physicianInterpretation.flaggedAnomalies.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-united-navy flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Flagged Anomalies
                </h4>
                {physicianInterpretation.flaggedAnomalies
                  .filter((_, idx) => !dismissedAnomalies.has(idx))
                  .map((anomaly, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-amber-200 bg-amber-50/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge 
                              variant="outline" 
                              className={getSeverityColor(anomaly.severity)}
                            >
                              {anomaly.severity.toUpperCase()}
                            </Badge>
                            <span className={cn(
                              "text-xs font-medium",
                              getConfidenceColor(anomaly.confidence)
                            )}>
                              {Math.round(anomaly.confidence * 100)}% conf.
                            </span>
                          </div>
                          <p className="text-sm font-medium text-foreground">
                            {anomaly.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {anomaly.rationale}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAcknowledgeAnomaly(idx)}
                            className="h-7 w-7 p-0"
                            title="Acknowledge"
                          >
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDismissAnomaly(idx)}
                            className="h-7 w-7 p-0"
                            title="Dismiss"
                          >
                            <XCircle className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Clinical Summary */}
            <div className="p-3 rounded-lg bg-united-blue-muted/10 border border-united-blue-light/30">
              <h4 className="text-sm font-medium text-united-navy mb-2">
                Clinical Summary
              </h4>
              <p className="text-sm">{physicianInterpretation.clinicalSummary}</p>
            </div>

            {/* Trend Analysis */}
            {physicianInterpretation.trendAnalysis && 
             physicianInterpretation.trendAnalysis.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-united-navy flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Trend Analysis
                </h4>
                <div className="grid gap-2">
                  {physicianInterpretation.trendAnalysis.map((trend, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded border border-muted bg-muted/20"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{trend.vital}</span>
                        <Badge variant="outline" className="text-xs">
                          {trend.delta}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {trend.timeframe}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cross-Vital Correlations */}
            {physicianInterpretation.correlations && 
             physicianInterpretation.correlations.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-united-navy flex items-center gap-2">
                  <GitBranch className="h-4 w-4" />
                  Cross-Vital Correlations
                </h4>
                {physicianInterpretation.correlations.map((corr, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded border border-muted bg-muted/10 text-sm"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{corr.vitals.join(' ↔ ')}</span>
                      <Badge variant="secondary" className="text-xs">
                        r = {corr.coefficient.toFixed(2)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{corr.interpretation}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Reasoning Trace (Expandable) */}
            <Collapsible open={showReasoningTrace} onOpenChange={setShowReasoningTrace}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Input Data & Model Info
                  </span>
                  {showReasoningTrace ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2">
                <div className="p-3 rounded-lg border border-muted bg-muted/20 text-xs space-y-2">
                  {physicianInterpretation.inputMetadata && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Time Window:</span>
                        <span>
                          {new Date(physicianInterpretation.inputMetadata.timeWindowStart).toLocaleDateString()} 
                          {' - '}
                          {new Date(physicianInterpretation.inputMetadata.timeWindowEnd).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Readings Used:</span>
                        <span>{physicianInterpretation.inputMetadata.readingsCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Vitals Analyzed:</span>
                        <span>{physicianInterpretation.inputMetadata.vitalsUsed?.join(', ') || 'N/A'}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Model:</span>
                    <span>{physicianInterpretation.modelVersion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Overall Confidence:</span>
                    <span className={getConfidenceColor(physicianInterpretation.overallConfidence)}>
                      {Math.round(physicianInterpretation.overallConfidence * 100)}%
                    </span>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Overall Confidence Bar */}
            <div className="pt-2 border-t border-muted">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground">Overall Confidence</span>
                <span className={cn(
                  "text-xs font-medium",
                  getConfidenceColor(physicianInterpretation.overallConfidence)
                )}>
                  {Math.round(physicianInterpretation.overallConfidence * 100)}%
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    physicianInterpretation.overallConfidence >= 0.8 
                      ? "bg-green-500"
                      : physicianInterpretation.overallConfidence >= 0.5 
                        ? "bg-amber-500" 
                        : "bg-red-500"
                  )}
                  style={{ width: `${physicianInterpretation.overallConfidence * 100}%` }}
                />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default AcuVitalPhysicianAITile;
