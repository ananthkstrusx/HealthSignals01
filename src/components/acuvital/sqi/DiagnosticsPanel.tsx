/**
 * Diagnostics Panel
 * Debug logs, pipeline comparison, and issue detection
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bug, Download, RefreshCw } from 'lucide-react';
import { useVFSQI } from '@/hooks/useVFSQI';
import { DiagnosticLog } from '@/services/vitalfusion/sqi/diagnostics';
import { useToast } from '@/hooks/use-toast';

export const DiagnosticsPanel: React.FC = () => {
  const { getDiagnostics, generateReport } = useVFSQI();
  const { toast } = useToast();
  const [logs, setLogs] = useState<DiagnosticLog[]>([]);

  const loadLogs = () => {
    setLogs(getDiagnostics(20));
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleDownloadReport = () => {
    const report = generateReport();
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vf-sqi-diagnostic-report-${new Date().toISOString()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Report Downloaded",
      description: "Diagnostic report has been saved.",
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bug className="h-5 w-5" />
                Pipeline Diagnostics
              </CardTitle>
              <CardDescription>Real-time debugging and issue detection</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={loadLogs}>
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadReport}>
                <Download className="h-4 w-4 mr-1" />
                Export Report
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No diagnostic logs available. Run a scan to generate logs.
            </p>
          ) : (
            <div className="space-y-3">
              {logs.map((log, index) => (
                <Card key={index} className="border-muted">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold text-sm capitalize">{log.biomarker}</h4>
                        <p className="text-xs text-muted-foreground">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant={log.vfsqi.quality === 'high' ? 'default' : log.vfsqi.quality === 'medium' ? 'secondary' : 'destructive'}>
                        SQI: {log.vfsqi.vfsqi}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">Raw SpectraSense:</span>
                        <span className="ml-2 font-mono">{log.rawPredictions.rppg.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Raw Facial:</span>
                        <span className="ml-2 font-mono">{log.rawPredictions.facial.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Calibrated SpectraSense:</span>
                        <span className="ml-2 font-mono">{log.calibrated.rppg_corrected.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Calibrated Facial:</span>
                        <span className="ml-2 font-mono">{log.calibrated.facial_corrected.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Smoothed Fused:</span>
                        <span className="ml-2 font-mono">{log.smoothed.fused.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Final Value:</span>
                        <span className="ml-2 font-mono font-semibold">{log.guardrail.value.toFixed(2)}</span>
                      </div>
                    </div>

                    {log.guardrail.corrected && (
                      <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <p className="text-xs text-yellow-800">
                          <strong>⚠️ Guardrail Applied:</strong> {log.guardrail.reason}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Issue Detection</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            The diagnostics system automatically detects:
          </p>
          <ul className="list-disc list-inside space-y-1 text-xs ml-2">
            <li>Negative biomarker predictions from SpectraSense or facial pipelines</li>
            <li>Wild variance (&gt;50% change between predictions and smoothed values)</li>
            <li>Low quality scans (VF-SQI &lt; 45)</li>
            <li>Calibration coefficient issues (check if A/B values need updating)</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};
