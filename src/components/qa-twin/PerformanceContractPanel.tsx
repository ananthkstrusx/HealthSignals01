/**
 * Performance Contract Panel
 * 
 * Displays the immutable performance contract, evaluation results,
 * auto-correction logs, and drift alerts.
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Play,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { PERFORMANCE_CONTRACT } from '@/services/qaTwin/performanceContract';
import { runEvaluationCycle, type EvaluationCycleResult, type EvaluationStatus } from '@/services/qaTwin/qaEvaluationLoop';
import { attemptAutoCorrection, type AutoCorrectionResult } from '@/services/qaTwin/qaAutoCorrection';
import { generateMachineReport, generateHumanReport } from '@/services/qaTwin/qaReportingService';

const StatusIcon = ({ status }: { status: EvaluationStatus }) => {
  switch (status) {
    case 'PASS': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case 'WARN': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    case 'FAIL': return <XCircle className="h-4 w-4 text-red-500" />;
  }
};

const StatusBadgePerf = ({ status }: { status: EvaluationStatus }) => {
  const colors: Record<EvaluationStatus, string> = {
    PASS: 'bg-green-500/20 text-green-400 border-green-500/30',
    WARN: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    FAIL: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  return (
    <Badge variant="outline" className={`${colors[status]} flex items-center gap-1`}>
      <StatusIcon status={status} />
      {status}
    </Badge>
  );
};

function formatRange(range: [number, number] | null): string {
  if (!range) return '—';
  return `${(range[0] * 100).toFixed(0)}–${(range[1] * 100).toFixed(0)}%`;
}

export function PerformanceContractPanel() {
  const [evalResult, setEvalResult] = useState<EvaluationCycleResult | null>(null);
  const [corrections, setCorrections] = useState<AutoCorrectionResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const handleRunEvaluation = useCallback(() => {
    setIsRunning(true);
    try {
      const result = runEvaluationCycle();
      setEvalResult(result);

      // Auto-correct any failures
      const newCorrections: AutoCorrectionResult[] = [];
      for (const r of result.results) {
        if (r.status === 'FAIL') {
          const correction = attemptAutoCorrection(r, r.contractEntry);
          newCorrections.push(correction);
        }
      }
      setCorrections(newCorrections);

      toast.success(`Evaluation complete: ${result.summary.passed} PASS, ${result.summary.warned} WARN, ${result.summary.failed} FAIL`);
    } catch (e) {
      toast.error('Evaluation failed');
    } finally {
      setIsRunning(false);
    }
  }, []);

  const handleExportJSON = useCallback(() => {
    if (!evalResult) return;
    const report = generateMachineReport(evalResult, corrections);
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qa-performance-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [evalResult, corrections]);

  const handleExportMarkdown = useCallback(() => {
    if (!evalResult) return;
    const report = generateHumanReport(evalResult, corrections);
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qa-performance-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [evalResult, corrections]);

  return (
    <div className="space-y-4">
      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleRunEvaluation} disabled={isRunning} className="gap-2">
          {isRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Run Evaluation Cycle
        </Button>
        {evalResult && (
          <>
            <Button variant="outline" size="sm" onClick={handleExportJSON} className="gap-1">
              <Download className="h-3 w-3" /> JSON
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportMarkdown} className="gap-1">
              <Download className="h-3 w-3" /> Markdown
            </Button>
          </>
        )}
      </div>

      {/* Summary */}
      {evalResult && (
        <div className="grid grid-cols-4 gap-3">
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{evalResult.summary.total}</div>
            <div className="text-xs text-muted-foreground">Total</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-green-500">{evalResult.summary.passed}</div>
            <div className="text-xs text-muted-foreground">Pass</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-yellow-500">{evalResult.summary.warned}</div>
            <div className="text-xs text-muted-foreground">Warn</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-red-500">{evalResult.summary.failed}</div>
            <div className="text-xs text-muted-foreground">Fail</div>
          </CardContent></Card>
        </div>
      )}

      {/* Performance Contract Table */}
      <Card>
        <CardHeader className="px-3 sm:px-6 py-3 sm:py-4">
          <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
            <Activity className="h-4 w-4 sm:h-5 sm:w-5" />
            Performance Contract
          </CardTitle>
          <CardDescription className="text-[10px] sm:text-sm">
            Immutable per-parameter targets from the Master Performance Table
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <ScrollArea className="h-[400px]">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-3 font-medium">Parameter</th>
                    <th className="text-left py-2 pr-3 font-medium">Engine</th>
                    <th className="text-left py-2 pr-3 font-medium">Sensitivity</th>
                    <th className="text-left py-2 pr-3 font-medium">Specificity</th>
                    <th className="text-left py-2 pr-3 font-medium">AUC</th>
                    <th className="text-center py-2 pr-3 font-medium">Min Scans</th>
                    {evalResult && <th className="text-center py-2 font-medium">Status</th>}
                  </tr>
                </thead>
                <tbody>
                  {PERFORMANCE_CONTRACT.map((entry) => {
                    const evalEntry = evalResult?.results.find(r => r.parameter === entry.parameter);
                    return (
                      <tr key={entry.parameter} className="border-b border-border/50 hover:bg-accent/30">
                        <td className="py-2 pr-3 font-medium">{entry.parameter}</td>
                        <td className="py-2 pr-3">
                          <Badge variant="secondary" className="text-[10px]">{entry.engine}</Badge>
                        </td>
                        <td className="py-2 pr-3">{formatRange(entry.sensitivity)}</td>
                        <td className="py-2 pr-3">{formatRange(entry.specificity)}</td>
                        <td className="py-2 pr-3">{formatRange(entry.auc)}</td>
                        <td className="py-2 pr-3 text-center">{entry.minScans}</td>
                        {evalResult && (
                          <td className="py-2 text-center">
                            {evalEntry ? <StatusBadgePerf status={evalEntry.status} /> : <Badge variant="outline">—</Badge>}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Auto-Correction Log */}
      {corrections.length > 0 && (
        <Card>
          <CardHeader className="px-3 sm:px-6 py-3">
            <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Auto-Corrections
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
            <div className="space-y-2">
              {corrections.map((c, i) => (
                <div key={i} className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={c.corrected ? 'default' : 'destructive'} className="text-[10px]">
                      {c.corrected ? 'Applied' : 'Escalated'}
                    </Badge>
                    <span className="font-medium text-sm">{c.parameter}</span>
                  </div>
                  {c.attempts.map((a, j) => (
                    <p key={j} className="text-xs text-muted-foreground">
                      {a.action}: {a.beforeValue} → {a.afterValue}
                    </p>
                  ))}
                  {c.escalation && (
                    <Alert className="mt-2 py-2">
                      <AlertTriangle className="h-3 w-3" />
                      <AlertDescription className="text-xs">{c.escalation}</AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
