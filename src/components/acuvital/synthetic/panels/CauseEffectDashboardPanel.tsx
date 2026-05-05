/**
 * Cause-Effect Dashboard Panel
 * 
 * Displays the impact of calibration changes:
 * - What parameter was changed
 * - Why behavior changed
 * - Which metrics were affected
 * - Tradeoffs introduced
 * - Release gate status
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Save,
  RotateCcw,
  FileText
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { CauseEffectReport } from '@/types/calibrationTypes';
import { saveCalibrationAudit } from '@/services/acuvital/calibration/CalibrationSimulationService';

interface CauseEffectDashboardPanelProps {
  report: CauseEffectReport | null;
  onApplyToStaging?: (auditId: string) => void;
  onDiscard?: () => void;
}

export const CauseEffectDashboardPanel: React.FC<CauseEffectDashboardPanelProps> = ({
  report,
  onApplyToStaging,
  onDiscard,
}) => {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = React.useState(false);
  
  if (!report) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <FileText className="h-12 w-12 mb-4 opacity-50" />
          <p className="text-lg font-medium">No Simulation Results</p>
          <p className="text-sm">Run a what-if simulation to see cause-effect analysis</p>
        </CardContent>
      </Card>
    );
  }
  
  const handleApplyToStaging = async () => {
    if (!user?.id) {
      toast.error('You must be logged in');
      return;
    }
    
    setIsSaving(true);
    try {
      const auditId = await saveCalibrationAudit(report, user.id, true);
      if (auditId) {
        toast.success('Calibration saved and applied to staging');
        onApplyToStaging?.(auditId);
      } else {
        toast.error('Failed to save calibration');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save calibration');
    } finally {
      setIsSaving(false);
    }
  };
  
  const formatDelta = (before: number, after: number, invertBetter: boolean = false): {
    delta: string;
    isPositive: boolean;
    icon: React.ReactNode;
  } => {
    const diff = after - before;
    const isPositive = invertBetter ? diff < 0 : diff > 0;
    
    return {
      delta: `${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(1)}%`,
      isPositive,
      icon: Math.abs(diff) < 0.005 ? (
        <Minus className="h-4 w-4 text-muted-foreground" />
      ) : isPositive ? (
        <TrendingUp className="h-4 w-4 text-success" />
      ) : (
        <TrendingDown className="h-4 w-4 text-destructive" />
      ),
    };
  };
  
  const { parameterChanged, metricsBefore, metricsAfter, tradeoffs, releaseGateDetails } = report;
  
  return (
    <div className="space-y-6">
      {/* What Changed */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">What Changed</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Parameter</p>
              <p className="font-mono font-medium">{parameterChanged.name}</p>
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Category</p>
              <Badge variant="outline" className="capitalize">
                {parameterChanged.category.replace('_', ' ')}
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Before</p>
                <p className="font-medium">{parameterChanged.currentValue} {parameterChanged.unit}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">After</p>
                <p className="font-medium text-warning">
                  {parameterChanged.proposedValue} {parameterChanged.unit}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Why Behavior Changed */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="h-4 w-4" />
            Why Behavior Changed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{report.why}</p>
        </CardContent>
      </Card>
      
      {/* Metrics Impact */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Metrics Impact (Persistence-Validated Windows)
          </CardTitle>
          <CardDescription>
            Measured on {report.windowCount.toLocaleString()} validated decision windows
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 font-medium">Metric</th>
                  <th className="text-center py-2 font-medium">Before</th>
                  <th className="text-center py-2 font-medium">After</th>
                  <th className="text-center py-2 font-medium">Delta</th>
                  <th className="text-center py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {/* Sensitivity */}
                <tr className="border-b">
                  <td className="py-2">Sensitivity</td>
                  <td className="text-center py-2">{(metricsBefore.sensitivity * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">{(metricsAfter.sensitivity * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">
                    <span className={`flex items-center justify-center gap-1 ${
                      formatDelta(metricsBefore.sensitivity, metricsAfter.sensitivity).isPositive 
                        ? 'text-success' : 'text-destructive'
                    }`}>
                      {formatDelta(metricsBefore.sensitivity, metricsAfter.sensitivity).icon}
                      {formatDelta(metricsBefore.sensitivity, metricsAfter.sensitivity).delta}
                    </span>
                  </td>
                  <td className="text-center py-2">
                    {releaseGateDetails.gates.sensitivity.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-success mx-auto" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive mx-auto" />
                    )}
                  </td>
                </tr>
                
                {/* Specificity */}
                <tr className="border-b">
                  <td className="py-2">Specificity</td>
                  <td className="text-center py-2">{(metricsBefore.specificity * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">{(metricsAfter.specificity * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">
                    <span className={`flex items-center justify-center gap-1 ${
                      formatDelta(metricsBefore.specificity, metricsAfter.specificity).isPositive 
                        ? 'text-success' : 'text-destructive'
                    }`}>
                      {formatDelta(metricsBefore.specificity, metricsAfter.specificity).icon}
                      {formatDelta(metricsBefore.specificity, metricsAfter.specificity).delta}
                    </span>
                  </td>
                  <td className="text-center py-2">
                    {releaseGateDetails.gates.specificity.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-success mx-auto" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive mx-auto" />
                    )}
                  </td>
                </tr>
                
                {/* Accuracy */}
                <tr className="border-b">
                  <td className="py-2">Accuracy</td>
                  <td className="text-center py-2">{(metricsBefore.accuracy * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">{(metricsAfter.accuracy * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">
                    <span className={`flex items-center justify-center gap-1 ${
                      formatDelta(metricsBefore.accuracy, metricsAfter.accuracy).isPositive 
                        ? 'text-success' : 'text-destructive'
                    }`}>
                      {formatDelta(metricsBefore.accuracy, metricsAfter.accuracy).icon}
                      {formatDelta(metricsBefore.accuracy, metricsAfter.accuracy).delta}
                    </span>
                  </td>
                  <td className="text-center py-2">
                    {releaseGateDetails.gates.accuracy.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-success mx-auto" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive mx-auto" />
                    )}
                  </td>
                </tr>
                
                {/* False Crisis Rate */}
                <tr>
                  <td className="py-2">False Crisis Rate</td>
                  <td className="text-center py-2">{(metricsBefore.falseCrisisRate * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">{(metricsAfter.falseCrisisRate * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">
                    <span className={`flex items-center justify-center gap-1 ${
                      formatDelta(metricsBefore.falseCrisisRate, metricsAfter.falseCrisisRate, true).isPositive 
                        ? 'text-success' : 'text-destructive'
                    }`}>
                      {formatDelta(metricsBefore.falseCrisisRate, metricsAfter.falseCrisisRate, true).icon}
                      {formatDelta(metricsBefore.falseCrisisRate, metricsAfter.falseCrisisRate, true).delta}
                    </span>
                  </td>
                  <td className="text-center py-2">
                    {releaseGateDetails.gates.falseCrisis.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-success mx-auto" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive mx-auto" />
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      
      {/* Tradeoffs */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tradeoffs Introduced</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Improved */}
          {tradeoffs.improved.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span className="text-sm font-medium text-success">Improved</span>
              </div>
              <ul className="space-y-1 ml-6">
                {tradeoffs.improved.map((item, i) => (
                  <li key={i} className="text-sm text-muted-foreground">
                    • {item.explanation}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Degraded */}
          {tradeoffs.degraded.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <span className="text-sm font-medium text-warning">Degraded</span>
              </div>
              <ul className="space-y-1 ml-6">
                {tradeoffs.degraded.map((item, i) => (
                  <li key={i} className="text-sm text-muted-foreground">
                    • {item.explanation}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Unchanged */}
          {tradeoffs.unchanged.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Minus className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">Unchanged</span>
              </div>
              <ul className="space-y-1 ml-6">
                {tradeoffs.unchanged.map((item, i) => (
                  <li key={i} className="text-sm text-muted-foreground">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Warnings */}
      {report.warnings.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Warnings</AlertTitle>
          <AlertDescription>
            <ul className="mt-2 space-y-1">
              {report.warnings.map((warning, i) => (
                <li key={i}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Release Gate Status */}
      <Card className={report.releaseGatePassed ? 'border-success' : 'border-destructive'}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            Release Gate Status
            {report.releaseGatePassed ? (
              <Badge className="bg-success text-success-foreground">PASSED</Badge>
            ) : (
              <Badge variant="destructive">FAILED</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              {releaseGateDetails.gates.sensitivity.passed ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span className="text-sm">
                Sensitivity ≥ 90%: {(releaseGateDetails.gates.sensitivity.actual * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              {releaseGateDetails.gates.specificity.passed ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span className="text-sm">
                Specificity ≥ 90%: {(releaseGateDetails.gates.specificity.actual * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              {releaseGateDetails.gates.accuracy.passed ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span className="text-sm">
                Accuracy ≈ 90%: {(releaseGateDetails.gates.accuracy.actual * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              {releaseGateDetails.gates.falseCrisis.passed ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <XCircle className="h-4 w-4 text-destructive" />
              )}
              <span className="text-sm">
                False Crisis ≈ 0%: {(releaseGateDetails.gates.falseCrisis.actual * 100).toFixed(1)}%
              </span>
            </div>
          </div>
          
          {releaseGateDetails.blockers.length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-sm font-medium text-destructive mb-2">Blockers:</p>
                <ul className="space-y-1">
                  {releaseGateDetails.blockers.map((blocker, i) => (
                    <li key={i} className="text-sm text-muted-foreground">
                      • {blocker}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
          
          {/* Actions */}
          <Separator />
          <div className="flex items-center gap-3">
            <Button
              onClick={handleApplyToStaging}
              disabled={!report.releaseGatePassed || isSaving}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? 'Saving...' : 'Apply to Staging'}
            </Button>
            <Button
              variant="outline"
              onClick={onDiscard}
              className="flex-1"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Discard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
