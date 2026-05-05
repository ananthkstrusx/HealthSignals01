/**
 * Coefficient Governance Panel — AIBVM Dashboard
 * 
 * Surfaces CAAE calibrated mode config: dampening, clamping,
 * confidence gate, reconciliation bridge, and frozen learning rate.
 */

import { useEffect, useState } from 'react';
import { Shield, Activity, Lock, ArrowLeftRight, Gauge, Beaker } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { calibratedConfigLoader } from '@/services/acuvital/cglLite/calibratedConfigLoader';
import type { CalibratedCoefficientConfig } from '@/services/acuvital/cglLite/types';

const SYSTEM_LABELS: Record<string, string> = {
  vitals: '❤️ Vitals',
  respiratory: '🌬️ Respiratory',
  neuro: '🧠 Neuro',
  metabolic: '🔥 Metabolic',
  renal: '🧪 Renal',
  electrolytes: '⚡ Electrolytes',
  circadian: '🌙 Circadian',
};

export function CoefficientGovernancePanel() {
  const [config, setConfig] = useState<CalibratedCoefficientConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    calibratedConfigLoader.getActiveConfig().then(c => {
      setConfig(c);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!config) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            No Calibrated Config
          </CardTitle>
          <CardDescription>
            No active CAAE calibrated configuration found. Coefficients operate in uncalibrated (active) mode only.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-primary/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Coefficient Governance — CAAE
              </CardTitle>
              <CardDescription>
                Dual-mode coefficient system: Active (uncalibrated) + Passive (calibrated)
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="border-primary text-primary">
                {config.configVersion}
              </Badge>
              <Badge className="bg-primary text-primary-foreground">
                {config.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Coefficient Clamp */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Lock className="h-4 w-4 text-destructive" />
              Coefficient Clamp (Hard Guardrail)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">Min</span>
              <span className="font-mono font-bold">{config.coefficientClamp.min}</span>
            </div>
            <Progress value={((config.coefficientClamp.max - config.coefficientClamp.min) / 0.4) * 100} className="h-2" />
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-muted-foreground">Max</span>
              <span className="font-mono font-bold">{config.coefficientClamp.max}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              k_cal ∈ [{config.coefficientClamp.min}, {config.coefficientClamp.max}] — Non-negotiable
            </p>
          </CardContent>
        </Card>

        {/* Confidence Gate */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Gauge className="h-4 w-4 text-amber-500" />
              Confidence Gate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold text-center mb-2">
              {config.confidenceGate}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              If C_system &lt; {config.confidenceGate} → coefficients ignored entirely
            </p>
            <Separator className="my-3" />
            <div className="text-xs space-y-1">
              <div className="flex justify-between">
                <span>Output deviation ε</span>
                <span className="font-mono">{config.outputDeviationEpsilon}</span>
              </div>
              <div className="flex justify-between">
                <span>Device truth override</span>
                <span className="font-mono">|adj − truth| &gt; ε</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Learning & Anchoring */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Beaker className="h-4 w-4 text-blue-500" />
              Frozen Learning + Anchor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">β_cal (learning rate)</span>
                <span className="font-mono font-bold text-sm">{config.learningRateCal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">λ_cal (synthetic anchor)</span>
                <span className="font-mono font-bold text-sm">{config.syntheticAnchorLambda}</span>
              </div>
              <Separator />
              <p className="text-xs text-muted-foreground">
                Calibrated mode does NOT learn from raw signals — only aligns slowly to uncalibrated insights
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Dampening Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            Per-System Coefficient Dampening
          </CardTitle>
          <CardDescription>
            Maximum allowed coefficient influence per physiological system in calibrated mode
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Object.entries(config.systemDampening).map(([system, maxInfluence]) => (
              <div key={system} className="rounded-lg border p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    {SYSTEM_LABELS[system] ?? system}
                  </span>
                  <Badge variant={maxInfluence <= 0.03 ? 'destructive' : maxInfluence <= 0.05 ? 'secondary' : 'outline'}>
                    ±{(maxInfluence * 100).toFixed(0)}%
                  </Badge>
                </div>
                <Progress value={maxInfluence * 1000} className="h-1.5" />
                <p className="text-[10px] text-muted-foreground mt-1">
                  {maxInfluence <= 0.03 ? '🔒 Strongly limited' : maxInfluence <= 0.05 ? '⚠️ Mild' : '✅ Safe to allow'}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reconciliation Bridge */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-primary" />
            Reconciliation Bridge
          </CardTitle>
          <CardDescription>
            Calibrated → Uncalibrated feedback: k_uncal_new = k_uncal × (Output_cal / Output_uncal)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Badge className={config.reconciliationEnabled ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}>
              {config.reconciliationEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
            <span className="text-xs text-muted-foreground">
              Correction ratio bounded to [0.85, 1.15] to prevent runaway
            </span>
          </div>
          <Separator className="my-3" />
          <div className="text-xs text-muted-foreground grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="font-semibold text-foreground">🧪 Synthetic</div>
              <div>Defines initial k</div>
            </div>
            <div>
              <div className="font-semibold text-foreground">🔄 Uncalibrated</div>
              <div>Learns aggressively</div>
            </div>
            <div>
              <div className="font-semibold text-foreground">⚖️ Calibrated</div>
              <div>Stabilizes & anchors</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
