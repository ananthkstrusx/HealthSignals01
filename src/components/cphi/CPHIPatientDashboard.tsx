/**
 * CPHI Patient Dashboard — Personal health score, indices, risk, baseline insights, and PhysioTrace trajectory
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Heart, Wind, Brain, AlertTriangle, TrendingUp, Loader2, Compass, Shield, Lightbulb, Zap } from 'lucide-react';
import { usePatientCPHI } from '@/hooks/cphi/useCPHIData';
import { useAuth } from '@/contexts/AuthContext';
import CPHIDemoBanner from './CPHIDemoBanner';

const CPHIPatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const { result, longitudinalBaseline, physioTraceState, isLoading, isDemoMode } = usePatientCPHI(user?.id);

  if (isLoading || !result) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { cphi, vsi, mbi, nrc, risk } = result;

  return (
    <div className="space-y-6">
      <CPHIDemoBanner visible={isDemoMode} />

      {/* CPHI Score Hero */}
      <Card className="border-[hsl(var(--united-gold))]/30">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative w-36 h-36 flex-shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                <circle cx="60" cy="60" r="52" fill="none" stroke={getCPHIColor(cphi.category)} strokeWidth="8" strokeDasharray={`${(cphi.score / 100) * 327} 327`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-foreground">{cphi.score}</span>
                <span className="text-xs text-muted-foreground">CPHI</span>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">Preventive Health Score</h2>
                <Badge variant="outline" className={getCPHIBadgeClass(cphi.category)}>{cphi.label}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{cphi.interpretation}</p>
              <p className="text-xs text-muted-foreground italic">AI Estimate – Not for Diagnostics</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sub-Scores */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {[
          { label: 'Stability', value: cphi.subScores.stability, icon: Activity },
          { label: 'Metabolic', value: cphi.subScores.metabolic, icon: Heart },
          { label: 'Autonomic', value: cphi.subScores.autonomic, icon: Brain },
          { label: 'Risk Score', value: cphi.subScores.risk, icon: AlertTriangle },
          { label: 'Baseline', value: cphi.subScores.baseline, icon: TrendingUp },
        ].map((sub) => (
          <Card key={sub.label}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <sub.icon className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">{sub.label}</span>
              </div>
              <div className="text-lg font-bold text-foreground">{sub.value}</div>
              <Progress value={sub.value} className="h-1.5" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* PhysioTrace Trajectory */}
      {physioTraceState && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Compass className="h-4 w-4 text-muted-foreground" />
              PhysioTrace™ Trajectory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Direction</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className={getDirectionClass(physioTraceState.direction)}>
                    {physioTraceState.direction}
                  </Badge>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Reserve State</span>
                <Badge variant="outline" className={getReserveClass(physioTraceState.reserveState)}>
                  {physioTraceState.reserveState}
                </Badge>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Compensation</span>
                <Badge variant="outline" className={getCompensationClass(physioTraceState.compensation)}>
                  {physioTraceState.compensation}
                </Badge>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-muted-foreground">Adaptation Effort</span>
                <Badge variant="secondary" className="capitalize">
                  {physioTraceState.adaptationEffort}
                </Badge>
              </div>
            </div>
            <p className="text-sm text-muted-foreground italic">{physioTraceState.narrative}</p>
          </CardContent>
        </Card>
      )}

      {/* Longitudinal Baseline Insights */}
      {longitudinalBaseline && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              Longitudinal Baseline
              <Badge variant="secondary" className="ml-auto text-xs capitalize">
                {longitudinalBaseline.baselineStatus}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Detected Patterns */}
            {longitudinalBaseline.detectedPatterns.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Detected Patterns</span>
                </div>
                <div className="space-y-1.5">
                  {longitudinalBaseline.detectedPatterns.map((p, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-md bg-accent/50">
                      <Badge variant="outline" className="text-xs shrink-0">{p.label}</Badge>
                      <span className="text-xs text-muted-foreground">{p.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Personalized Insights */}
            {longitudinalBaseline.personalizedInsights.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Insights</span>
                </div>
                <ul className="space-y-1">
                  {longitudinalBaseline.personalizedInsights.map((insight, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className="text-muted-foreground/60 mt-0.5">•</span>
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Trend Indicators */}
            {longitudinalBaseline.trendIndicators.filter(t => t.magnitude > 0.1).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {longitudinalBaseline.trendIndicators
                  .filter(t => t.magnitude > 0.1)
                  .map((t, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {t.metric.replace(/_/g, ' ')} {t.direction === 'rising' ? '↑' : t.direction === 'falling' ? '↓' : '→'}
                    </Badge>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Composite Indices */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <IndexCard title="Vital Stability Index" acronym="VSI" score={vsi.score} interpretation={vsi.interpretation} details={[{ label: 'HRV Norm', value: vsi.hrvNorm }, { label: 'HR Deviation', value: vsi.hrDeviationNorm }, { label: 'RR Variability', value: vsi.rrVariabilityNorm }]} />
        <IndexCard title="Metabolic Balance Index" acronym="MBI" score={mbi.score} interpretation={mbi.interpretation} details={[{ label: 'Perfusion', value: mbi.perfusionStability }, { label: 'HRV Norm', value: mbi.hrvNorm }, { label: 'Pulse Amp', value: mbi.pulseAmplitudeConsistency }]} />
        <IndexCard title="Neuro-Regulatory Coherence" acronym="NRC" score={nrc.score} interpretation={nrc.interpretation} details={[{ label: 'Coherence', value: nrc.coherenceRatio }, { label: 'Resp Coupling', value: nrc.respirationCoupling }]} />
      </div>

      {/* Risk Intelligence */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            Risk Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {([
            { label: 'Cardiovascular', domain: risk.cardiovascular, icon: Heart },
            { label: 'Metabolic', domain: risk.metabolic, icon: Activity },
            { label: 'Autonomic', domain: risk.autonomic, icon: Brain },
            { label: 'Respiratory', domain: risk.respiratory, icon: Wind },
          ] as const).map((r) => (
            <div key={r.label} className="flex items-center gap-3">
              <r.icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-foreground">{r.label}</span>
                  <Badge variant="outline" className={getRiskBadgeClass(r.domain.level)}>{r.domain.level}</Badge>
                </div>
                <Progress value={r.domain.probability * 100} className="h-1.5" />
                {r.domain.factors.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">{r.domain.factors.join(' · ')}</p>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

function IndexCard({ title, acronym, score, interpretation, details }: { title: string; acronym: string; score: number; interpretation: string; details: { label: string; value: number }[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center justify-between">
          <span>{title}</span>
          <Badge variant="secondary">{acronym}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-foreground">{(score * 100).toFixed(0)}</span>
          <Badge variant="outline" className="text-xs capitalize">{interpretation.replace(/_/g, ' ')}</Badge>
        </div>
        <Progress value={score * 100} className="h-1.5" />
        <div className="space-y-1">
          {details.map((d) => (
            <div key={d.label} className="flex justify-between text-xs">
              <span className="text-muted-foreground">{d.label}</span>
              <span className="text-foreground font-medium">{(d.value * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function getCPHIColor(category: string): string {
  switch (category) {
    case 'optimal': return 'hsl(142, 71%, 45%)';
    case 'mild_stress': return 'hsl(48, 96%, 53%)';
    case 'elevated_stress': return 'hsl(25, 95%, 53%)';
    case 'high_risk': return 'hsl(0, 84%, 60%)';
    default: return 'hsl(var(--muted))';
  }
}

function getCPHIBadgeClass(category: string): string {
  switch (category) {
    case 'optimal': return 'border-green-500/40 text-green-600 bg-green-50 dark:bg-green-950/30';
    case 'mild_stress': return 'border-yellow-500/40 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/30';
    case 'elevated_stress': return 'border-orange-500/40 text-orange-600 bg-orange-50 dark:bg-orange-950/30';
    case 'high_risk': return 'border-red-500/40 text-red-600 bg-red-50 dark:bg-red-950/30';
    default: return '';
  }
}

function getRiskBadgeClass(level: string): string {
  switch (level) {
    case 'low': return 'border-green-500/40 text-green-600';
    case 'moderate': return 'border-yellow-500/40 text-yellow-600';
    case 'elevated': return 'border-orange-500/40 text-orange-600';
    case 'high': return 'border-red-500/40 text-red-600';
    default: return '';
  }
}

function getDirectionClass(dir: string): string {
  switch (dir) {
    case 'improving': return 'border-green-500/40 text-green-600';
    case 'stabilizing': return 'border-blue-500/40 text-blue-600';
    case 'drifting': return 'border-orange-500/40 text-orange-600';
    default: return '';
  }
}

function getReserveClass(state: string): string {
  switch (state) {
    case 'adequate': return 'border-green-500/40 text-green-600';
    case 'strained': return 'border-yellow-500/40 text-yellow-600';
    case 'depleting': return 'border-red-500/40 text-red-600';
    default: return '';
  }
}

function getCompensationClass(comp: string): string {
  switch (comp) {
    case 'stable': return 'border-green-500/40 text-green-600';
    case 'strained': return 'border-yellow-500/40 text-yellow-600';
    case 'failing': return 'border-red-500/40 text-red-600';
    default: return '';
  }
}

export default CPHIPatientDashboard;
