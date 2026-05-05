/**
 * Lab Governance Panel for QA Twin
 * Displays lab governance status, assertions, and regression tracking
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { 
  Shield, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Play,
  Save,
  RefreshCw
} from 'lucide-react';
import { 
  ALL_LAB_PARAMETERS,
  LAB_GOVERNANCE_GUARD_VERSION,
  GUARD_SYSTEM_LAW,
  executeLabGovernanceGuard,
  saveKnownGoodState,
  getLastKnownGoodState,
  type GuardExecutionResult,
  type RegressionMemoryEntry
} from '@/services/qaTwin/labGovernanceGuard';
import { applyLabGovernance, LAB_GOVERNANCE_VERSION } from '@/services/vitalfusion/spectraSense/labGovernance';
import type { LabAnchoredParameter, LabGovernanceResult } from '@/services/vitalfusion/spectraSense/labGovernance/types';
import { useAuth } from '@/hooks/useAuth';

export function LabGovernancePanel() {
  const { user } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [guardResult, setGuardResult] = useState<GuardExecutionResult | null>(null);
  const [lastKnownGood, setLastKnownGood] = useState<RegressionMemoryEntry | null>(null);
  const [governanceResults, setGovernanceResults] = useState<Map<LabAnchoredParameter, LabGovernanceResult>>(new Map());

  const runLabGovernanceGuard = async () => {
    setIsRunning(true);
    try {
      const testContext = {
        userId: user?.id || 'qa-twin-test',
        calibrationState: { hasLabCalibration: true },
        isDiabetic: false,
        timestamp: new Date().toISOString(),
      };
      
      const testSignals = {
        perfusionIndex: 0.8,
        hr: 72,
        hrv: { rmssd: 45, lfHf: 1.2 },
        hydrationIndex: 0.85,
        spo2: 98,
        spo2Variability: 0.5,
        sqiGlobal: 0.9,
      };
      
      const results = new Map<LabAnchoredParameter, LabGovernanceResult>();
      for (const param of ALL_LAB_PARAMETERS) {
        const result = applyLabGovernance(param, testContext, testSignals);
        results.set(param, result);
      }
      
      setGovernanceResults(results);
      
      const result = await executeLabGovernanceGuard('lab_data_present', results);
      setGuardResult(result);
      
      const lkg = await getLastKnownGoodState();
      setLastKnownGood(lkg);
      
      if (result.passed) {
        toast.success('Lab Governance Guard passed all assertions');
      } else {
        toast.error(`Lab Governance Guard failed: ${result.summary.failed_assertions} assertions failed`);
      }
    } catch (error) {
      console.error('Lab Governance Guard error:', error);
      toast.error('Failed to run Lab Governance Guard');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveKnownGood = async () => {
    if (governanceResults.size === 0) {
      toast.error('Run the guard first to generate results');
      return;
    }
    
    const result = await saveKnownGoodState(governanceResults, user?.id, 'Manual save from QA Twin panel');
    if (result.success) {
      toast.success('Saved current state as known good');
      const lkg = await getLastKnownGoodState();
      setLastKnownGood(lkg);
    } else {
      toast.error(`Failed to save: ${result.error}`);
    }
  };

  return (
    <div className="space-y-4">
      <Alert className="bg-primary/5 border-primary/20">
        <Shield className="h-4 w-4" />
        <AlertDescription className="text-xs">
          <strong>System Law:</strong> {GUARD_SYSTEM_LAW.trim()}
        </AlertDescription>
      </Alert>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="outline">Guard v{LAB_GOVERNANCE_GUARD_VERSION}</Badge>
          <Badge variant="secondary">Governance v{LAB_GOVERNANCE_VERSION}</Badge>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={runLabGovernanceGuard} disabled={isRunning}>
            {isRunning ? <RefreshCw className="h-4 w-4 animate-spin mr-1" /> : <Play className="h-4 w-4 mr-1" />}
            Run Guard
          </Button>
          <Button size="sm" variant="outline" onClick={handleSaveKnownGood} disabled={governanceResults.size === 0}>
            <Save className="h-4 w-4 mr-1" />
            Save Known Good
          </Button>
        </div>
      </div>

      {guardResult && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              {guardResult.passed ? (
                <CheckCircle2 className="h-4 w-4 text-green-500" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
              Guard Result
              {guardResult.regressionDetected && (
                <Badge variant="destructive" className="ml-2">Regression Detected</Badge>
              )}
            </CardTitle>
            <CardDescription>
              {guardResult.summary.passed_assertions}/{guardResult.summary.total_assertions} assertions passed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="grid grid-cols-3 gap-2">
                {Array.from(governanceResults.entries()).map(([param, result]) => (
                  <div key={param} className="p-2 border rounded-md text-xs">
                    <div className="font-medium flex items-center gap-1">
                      {result.baselineState.resolved ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : result.failSafeTriggered ? (
                        <AlertTriangle className="h-3 w-3 text-yellow-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                      {param}
                    </div>
                    <div className="mt-1 text-muted-foreground">
                      <div>Baseline: {result.baselineState.resolved ? '✓' : '✗'}</div>
                      <div>Numeric: {result.numericDisplayAllowed ? '✓' : '✗'}</div>
                      <div>Risk: {result.riskEnabled ? '✓' : '✗'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {lastKnownGood && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Last Known Good State</CardTitle>
            <CardDescription>
              Saved: {new Date(lastKnownGood.created_at || '').toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-2 text-xs">
              <div className="p-2 bg-muted rounded">
                <div className="font-medium">Resolved</div>
                <div>{lastKnownGood.summary.resolved_count}/12</div>
              </div>
              <div className="p-2 bg-muted rounded">
                <div className="font-medium">Numeric</div>
                <div>{lastKnownGood.summary.numeric_visible_count}/12</div>
              </div>
              <div className="p-2 bg-muted rounded">
                <div className="font-medium">Risk</div>
                <div>{lastKnownGood.summary.risk_computed_count}/12</div>
              </div>
              <div className="p-2 bg-muted rounded">
                <div className="font-medium">Silent Cards</div>
                <div>{lastKnownGood.summary.silent_cards_count}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
