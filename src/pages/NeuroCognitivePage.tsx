/**
 * NeuroCognitive Engine Dashboard
 * Full NCE intelligence view — tile-based, no tabs, UA colors, mobile-first.
 * v1.1: Live face/eye from SpectraSense + EEG input provision.
 */

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Brain, RefreshCw, AlertTriangle, CheckCircle2, XCircle, ChevronDown,
  Activity, Eye, Cpu, Waves, ShieldCheck, Navigation, Zap, Radio
} from 'lucide-react';
import { NeuroCognitiveEngine } from '@/services/nce';
import type { NCEInput, NCEInsight, NCEModuleId, RiskLevel, BandedValue, EEGInput } from '@/services/nce/nceTypes';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { NCEEEGInput } from '@/components/nce/NCEEEGInput';

const MODULE_ICONS: Record<NCEModuleId, React.ReactNode> = {
  face: <Brain className="h-4 w-4" />,
  eye: <Eye className="h-4 w-4" />,
  physio: <Activity className="h-4 w-4" />,
  eeg: <Waves className="h-4 w-4" />,
  cross_modal: <Cpu className="h-4 w-4" />,
  temporal: <Navigation className="h-4 w-4" />,
  cognitive: <Brain className="h-4 w-4" />,
  trust: <ShieldCheck className="h-4 w-4" />,
};

const MODULE_LABELS: Record<NCEModuleId, string> = {
  face: 'Face Encoder', eye: 'Eye Tracker', physio: 'Physio Signals',
  eeg: 'EEG (Optional)', cross_modal: 'Cross-Modal Mapper',
  temporal: 'Temporal Engine', cognitive: 'Cognitive State', trust: 'Trust Layer',
};

const RISK_COLORS: Record<RiskLevel, string> = {
  low: 'text-green-600', medium: 'text-yellow-600', high: 'text-orange-600', critical: 'text-red-600',
};
const RISK_BG: Record<RiskLevel, string> = {
  low: 'bg-green-500', medium: 'bg-yellow-500', high: 'bg-orange-500', critical: 'bg-red-500',
};

function BandedMetric({ label, bv }: { label: string; bv: BandedValue }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground truncate">{label}</span>
        <span className="font-mono text-xs">{(bv.value * 100).toFixed(0)}% <span className="text-muted-foreground">({(bv.low * 100).toFixed(0)}–{(bv.high * 100).toFixed(0)})</span></span>
      </div>
      <div className="relative h-2 w-full rounded-full bg-secondary overflow-hidden">
        <div className="absolute h-full bg-united-gold/20 rounded-full" style={{ left: `${bv.low * 100}%`, width: `${(bv.high - bv.low) * 100}%` }} />
        <div className="h-full bg-united-gold rounded-full" style={{ width: `${bv.value * 100}%` }} />
      </div>
    </div>
  );
}

export default function NeuroCognitivePage() {
  const [insight, setInsight] = useState<NCEInsight | null>(null);
  const [isTraceOpen, setIsTraceOpen] = useState(false);
  const [eegData, setEegData] = useState<EEGInput | null>(null);
  const latestScan = useAcuVitalDataStore((s) => s.latestScan);

  const hasLiveData = !!latestScan?.vitals;
  const hasFace = !!(latestScan?.nceFeatures?.faceInput?.confidence && latestScan.nceFeatures.faceInput.confidence > 0);
  const hasEye = !!(latestScan?.nceFeatures?.eyeInput?.confidence && latestScan.nceFeatures.eyeInput.confidence > 0);
  const hasEeg = !!eegData;

  const nceInput: NCEInput = useMemo(() => ({
    userId: latestScan?.userId || 'demo-user',
    timestamp: new Date().toISOString(),
    physio: {
      heartRate: latestScan?.vitals?.heartRate ?? 78,
      systolicBP: latestScan?.vitals?.systolicBp ?? 132,
      diastolicBP: latestScan?.vitals?.diastolicBp ?? 84,
      spO2: latestScan?.vitals?.spo2 ?? 97,
      respiratoryRate: latestScan?.vitals?.respiratoryRate ?? 16,
      hrvSDNN: latestScan?.vitals?.hrv ?? 42,
      signalQualityScore: latestScan?.signalQualityScore ?? 0.82,
    },
    face: latestScan?.nceFeatures?.faceInput ?? undefined,
    eye: latestScan?.nceFeatures?.eyeInput ?? undefined,
    eeg: eegData ?? undefined,
  }), [latestScan, eegData]);

  const engine = useMemo(() => new NeuroCognitiveEngine(), []);

  const runAnalysis = () => setInsight(engine.analyze(nceInput));

  const handleEEGData = useCallback((data: EEGInput) => {
    setEegData(data);
  }, []);

  useMemo(() => { if (!insight) setInsight(engine.analyze(nceInput)); }, [nceInput]);

  if (!insight) return null;

  const cs = insight.cognitiveState;
  const dm = insight.derivedMetrics;
  const tt = insight.temporalTrajectory;
  const tl = insight.trustLayer;

  return (
    <div className="space-y-4 p-3 sm:p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Brain className="h-7 w-7 text-united-gold" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-united-navy dark:text-white">NeuroCognitive Engine</h1>
            <p className="text-sm text-muted-foreground">Brain-aligned cognitive intelligence — v{insight.engineVersion}</p>
          </div>
        </div>
        <Button onClick={runAnalysis} className="bg-united-navy text-white hover:bg-united-navy/90 min-h-[44px] touch-manipulation">
          <RefreshCw className="h-4 w-4 mr-2" /> Re-analyze
        </Button>
      </div>

      {/* Modality Status Banner */}
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-2">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground font-medium">Modalities:</span>
          <Badge variant="outline" className={hasLiveData ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
            <Activity className="h-3 w-3 mr-1" /> Physio {hasLiveData ? '✅' : '⚠️'}
          </Badge>
          <Badge variant="outline" className={hasFace ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
            <Brain className="h-3 w-3 mr-1" /> Face {hasFace ? '✅' : '❌'}
          </Badge>
          <Badge variant="outline" className={hasEye ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
            <Eye className="h-3 w-3 mr-1" /> Eye {hasEye ? '✅' : '❌'}
          </Badge>
          <Badge variant="outline" className={hasEeg ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
            <Waves className="h-3 w-3 mr-1" /> EEG {hasEeg ? '✅' : '❌'}
          </Badge>
        </div>
        {!hasLiveData && (
          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            ⚠️ No live scan — using fallback physio values. Run an AcuVital scan for full multi-modal analysis.
          </p>
        )}
        {hasLiveData && !hasFace && (
          <p className="text-xs text-muted-foreground mt-1">
            Face/Eye features will be extracted automatically from your next SpectraSense scan.
          </p>
        )}
      </div>

      {/* Tile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Unified Risk */}
        <Card className="border-united-gold/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white">Unified Neuro Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2 mb-2">
              <span className={`text-4xl font-bold ${RISK_COLORS[insight.unifiedRiskLevel]}`}>
                {(insight.unifiedRiskScore * 100).toFixed(0)}%
              </span>
              <Badge variant="outline" className={`${RISK_COLORS[insight.unifiedRiskLevel]} uppercase text-xs font-semibold`}>
                {insight.unifiedRiskLevel}
              </Badge>
            </div>
            <div className="relative h-3 w-full rounded-full bg-secondary overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${RISK_BG[insight.unifiedRiskLevel]}`} style={{ width: `${insight.unifiedRiskScore * 100}%` }} />
            </div>
          </CardContent>
        </Card>

        {/* Coherence */}
        <Card className="border-united-gold/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white">Cross-Modal Coherence</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <span className="text-4xl font-bold text-united-navy dark:text-united-gold">{(insight.coherenceScore * 100).toFixed(0)}%</span>
            <Progress value={insight.coherenceScore * 100} className="mt-3" />
            <p className="text-xs text-muted-foreground mt-2">
              {insight.coherenceScore > 0.8 ? 'High agreement' : insight.coherenceScore > 0.5 ? 'Moderate agreement' : 'Low — review contradictions'}
            </p>
          </CardContent>
        </Card>

        {/* Cognitive States */}
        <Card className="border-united-gold/20 md:col-span-2 lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white flex items-center gap-2">
              <Brain className="h-4 w-4 text-united-gold" /> Cognitive States
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <BandedMetric label="Cognitive Load" bv={cs.cognitive_load} />
            <BandedMetric label="Fatigue" bv={cs.fatigue} />
            <BandedMetric label="Attention" bv={cs.attention} />
            <BandedMetric label="Emotional Stability" bv={cs.emotional_stability} />
            <BandedMetric label="Neuro Risk" bv={cs.neuro_risk} />
            <BandedMetric label="Seizure Risk" bv={cs.seizure_risk} />
            <BandedMetric label="Decline Risk" bv={cs.decline_risk} />
          </CardContent>
        </Card>

        {/* Derived Metrics */}
        <Card className="border-united-gold/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white flex items-center gap-2">
              <Zap className="h-4 w-4 text-united-gold" /> Derived Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <BandedMetric label="Stability" bv={dm.stability} />
            <BandedMetric label="Deviation" bv={dm.deviation} />
            <BandedMetric label="Recovery Rate" bv={dm.recovery_rate} />
            <BandedMetric label="Variability Signature" bv={dm.variability_signature} />
          </CardContent>
        </Card>

        {/* Trust & Confidence */}
        <Card className="border-united-gold/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-united-gold" /> Trust & Confidence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <BandedMetric label="Confidence" bv={tl.confidence} />
            <BandedMetric label="Modality Agreement" bv={tl.modality_agreement} />
            <BandedMetric label="Signal Quality" bv={tl.signal_quality} />
          </CardContent>
        </Card>

        {/* Temporal Trajectory */}
        <Card className="border-united-gold/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white flex items-center gap-2">
              <Navigation className="h-4 w-4 text-united-gold" /> Temporal Trajectory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Direction</span>
              <Badge variant="outline" className="capitalize text-xs">{tt.trajectory_direction}</Badge>
            </div>
            <BandedMetric label="Drift Score" bv={tt.drift_score} />
            <BandedMetric label="Instability Index" bv={tt.instability_index} />
            <BandedMetric label="Recovery Rate" bv={tt.recovery_rate} />
          </CardContent>
        </Card>

        {/* Module Contributions */}
        <Card className="border-united-gold/20 md:col-span-2 lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-united-navy dark:text-white">Module Contributions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2">
              {insight.moduleContributions.map(mc => (
                <div key={mc.module} className="flex items-start gap-2 p-2 rounded-lg border bg-card">
                  <div className="mt-0.5">{MODULE_ICONS[mc.module]}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-xs truncate">{MODULE_LABELS[mc.module]}</span>
                      {mc.status === 'contributed' ? <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" /> : <XCircle className="h-3 w-3 text-muted-foreground shrink-0" />}
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">{mc.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Contradictions */}
        {insight.contradictions.length > 0 && (
          <Card className="border-destructive/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4" /> Contradictions ({insight.contradictions.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {insight.contradictions.map(c => (
                <div key={c.id} className="rounded-lg border p-2 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={c.severity === 'critical' ? 'destructive' : 'secondary'} className="text-[10px]">{c.severity}</Badge>
                    <span className="text-xs font-medium">{MODULE_LABELS[c.moduleA]} ↔ {MODULE_LABELS[c.moduleB]}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Recommendations */}
        {insight.recommendations.length > 0 && (
          <Card className="border-united-gold/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-united-navy dark:text-white">Recommendations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {insight.recommendations.map(r => (
                <div key={r.id} className="flex items-start gap-2 p-2 rounded hover:bg-muted/50">
                  <Badge variant="outline" className="text-[10px] mt-0.5 shrink-0">P{r.priority}</Badge>
                  <div>
                    <p className="text-xs">{r.text}</p>
                    <p className="text-[10px] text-muted-foreground">Source: {MODULE_LABELS[r.source]} · {r.category}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* EEG Input */}
        <NCEEEGInput onEEGData={handleEEGData} />
      </div>

      {/* Reasoning Trace */}
      <Collapsible open={isTraceOpen} onOpenChange={setIsTraceOpen}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors min-h-[44px] touch-manipulation">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base text-united-navy dark:text-white">Reasoning Trace</CardTitle>
                <ChevronDown className={`h-4 w-4 transition-transform ${isTraceOpen ? 'rotate-180' : ''}`} />
              </div>
              <CardDescription>Step-by-step NCE processing log</CardDescription>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent>
              <div className="space-y-1 font-mono text-xs">
                {insight.reasoning.map((r, i) => (
                  <div key={i} className="flex gap-2 py-1 border-b border-border/50 last:border-0">
                    <span className="text-muted-foreground w-6 shrink-0">#{r.step}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0 h-5">{r.module}</Badge>
                    <span className="text-muted-foreground">{r.detail}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center px-4">
        ⚕️ NeuroCognitive Engine provides AI-estimated brain-aligned cognitive signals. All outputs are non-diagnostic, for informational purposes only.
        Clinical decisions should always be made by qualified healthcare professionals. HIPAA/PDPA compliant — no raw video stored.
      </p>
    </div>
  );
}
