import { type ClinicianTileId } from './ClinicianTileNavigator';
import { type HealthLensClinicianData, type ClinicianMetric } from '@/hooks/useHealthLensClinicianData';
import { type HealthBand } from '@/hooks/useHealthLensData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Circle, ShieldCheck, AlertTriangle, Lightbulb, GitBranch, Clock, Activity } from 'lucide-react';

interface Props {
  tileId: ClinicianTileId;
  data: HealthLensClinicianData;
}

const bandBadgeColor = (b: HealthBand) => {
  switch (b) {
    case 'Optimal': case 'Normal': return 'bg-green-500/20 text-green-600 border-green-500/30';
    case 'Watch': return 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30';
    case 'Elevated': return 'bg-orange-500/20 text-orange-600 border-orange-500/30';
    case 'Low': return 'bg-blue-500/20 text-blue-600 border-blue-500/30';
    case 'Risk': return 'bg-red-500/20 text-red-600 border-red-500/30';
  }
};

function MetricRow({ m }: { m: ClinicianMetric }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 min-h-[44px]">
      <div className="space-y-0.5">
        <span className="text-sm font-medium">{m.label}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{m.valueRange} {m.unit}</span>
          <Badge variant="outline" className={`text-[10px] py-0 px-1.5 ${bandBadgeColor(m.band)}`}>{m.band}</Badge>
        </div>
      </div>
      <div className="text-right space-y-0.5">
        <span className="text-[10px] text-muted-foreground">Reliability: {m.reliability}</span>
        <br />
        <span className="text-[10px] text-muted-foreground">Variability: {m.variability}</span>
      </div>
    </div>
  );
}

function MetricCard({ title, metrics, extra }: { title: string; metrics: ClinicianMetric[]; extra?: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-0">
        {metrics.map((m, i) => <MetricRow key={i} m={m} />)}
        {extra}
      </CardContent>
    </Card>
  );
}

/** Simple mini waveform SVG for AFib visualization */
function AFibWaveform() {
  // Generate a simulated PPG waveform path
  const points: string[] = [];
  const width = 300;
  const height = 80;
  const segments = 60;
  
  for (let i = 0; i <= segments; i++) {
    const x = (i / segments) * width;
    const phase = (i / segments) * Math.PI * 8;
    // Simulate irregular rhythm with varying amplitude
    const irregularity = Math.sin(i * 0.7) * 0.3 + 1;
    const y = height / 2 - Math.sin(phase) * (height / 3) * irregularity + (Math.random() - 0.5) * 4;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <div className="p-3 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-2 mb-2">
        <Activity className="h-4 w-4 text-[hsl(var(--united-gold))]" />
        <span className="text-xs font-medium">AFib Waveform (PPG-derived)</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-20" preserveAspectRatio="none">
        <path
          d={points.join(' ')}
          fill="none"
          stroke="hsl(var(--united-navy))"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <p className="text-[10px] text-muted-foreground mt-1 italic">
        AI Estimate — PPG-derived rhythm approximation. Not a clinical ECG.
      </p>
    </div>
  );
}

export function ClinicianTilePanels({ tileId, data }: Props) {
  switch (tileId) {
    case 'vitals':
      return (
        <div className="space-y-4">
          <MetricCard title="Vitals" metrics={Object.values(data.vitals)} />
          <AFibWaveform />
        </div>
      );
    case 'recovery':
      return (
        <MetricCard title="Recovery" metrics={[data.recovery.recoveryScore, data.recovery.stressLevel]}
          extra={<p className="text-xs text-muted-foreground pt-2 italic">Pattern: {data.recovery.pattern}</p>} />
      );
    case 'cognitive':
      return (
        <MetricCard title="Cognitive" metrics={[data.cognitive.readiness, data.cognitive.fatigue]}
          extra={<p className="text-xs text-muted-foreground pt-2 italic">{data.cognitive.circadianCorrelation}</p>} />
      );
    case 'metabolic':
      return <MetricCard title="Metabolic" metrics={Object.values(data.metabolic)} />;
    case 'circadian':
      return (
        <MetricCard title="Circadian" metrics={[data.circadian.rhythmAlignment]}
          extra={
            <div className="pt-2 space-y-1">
              <p className="text-xs text-muted-foreground">Offset: {data.circadian.offset}</p>
              <p className="text-xs text-muted-foreground italic">Impact: {data.circadian.impact}</p>
            </div>
          } />
      );
    case 'predictive':
      return <MetricCard title="Predictive Risk" metrics={[data.predictive.cardioRisk, data.predictive.deteriorationRisk]} />;

    case 'ai-insights':
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[hsl(var(--united-gold))]" />AI Clinical Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.clinicalInsights.map((insight) => (
              <div key={insight.id} className="space-y-1 py-2 border-b border-border last:border-0">
                <p className="text-sm">{insight.text}</p>
                <p className="text-xs text-muted-foreground italic">↳ {insight.explainability}</p>
              </div>
            ))}
            <p className="text-[10px] text-muted-foreground italic pt-1">{data.coaDisclaimer}</p>
          </CardContent>
        </Card>
      );

    case 'system-impact':
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[hsl(var(--united-gold))]" />Cross-Disease Impact (CDIA)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Pattern: {data.systemImpact.pattern}</span>
              <Badge variant="outline" className={`text-[10px] ${bandBadgeColor(data.systemImpact.severity)}`}>
                {data.systemImpact.severity}
              </Badge>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Drivers:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {data.systemImpact.drivers.map((d, i) => (
                  <Badge key={i} variant="outline" className="text-[10px]">{d}</Badge>
                ))}
              </div>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Impact:</span>
              <ul className="mt-1 space-y-1">
                {data.systemImpact.impacts.map((imp, i) => (
                  <li key={i} className="text-sm flex items-start gap-1.5">
                    <AlertTriangle className="h-3 w-3 mt-0.5 text-orange-500 shrink-0" />{imp}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-muted-foreground">Trend: <span className="capitalize">{data.systemImpact.trend}</span></p>
          </CardContent>
        </Card>
      );

    case 'care-pathways':
      return (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Care Pathways</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.carePathways.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-border last:border-0 min-h-[44px]">
                <span className="text-sm">{p.name}</span>
                <Badge variant="outline" className={`text-[10px] ${p.status === 'active' ? 'border-green-500/30 text-green-600' : p.status === 'monitoring' ? 'border-yellow-500/30 text-yellow-600' : 'border-muted text-muted-foreground'}`}>
                  {p.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      );

    case 'tasks':
      return (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Clinical Tasks</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.tasks.map((task) => (
              <div key={task.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0 min-h-[44px]">
                {task.completed ? <CheckCircle className="h-4 w-4 text-green-500 shrink-0" /> : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
                <span className={`text-sm ${task.completed ? 'line-through text-muted-foreground' : ''}`}>{task.text}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      );

    case 'timeline':
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-[hsl(var(--united-gold))]" />Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.timeline.map((event) => (
              <div key={event.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0 min-h-[44px]">
                <span className={`text-xs font-bold mt-0.5 shrink-0 ${event.severity === 'risk' ? 'text-red-500' : event.severity === 'watch' ? 'text-yellow-500' : 'text-muted-foreground'}`}>
                  {event.day}
                </span>
                <span className="text-sm">{event.event}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      );

    case 'consent':
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[hsl(var(--united-gold))]" />Consent
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Status</span>
              <Badge variant="outline" className="border-green-500/30 text-green-600 text-[10px]">{data.consentInfo.status}</Badge>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Access:</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {data.consentInfo.accessList.map((a, i) => (
                  <Badge key={i} variant="outline" className="text-[10px]">{a}</Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Scope</span>
              <span>{data.consentInfo.scope}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Updated</span>
              <span>{data.consentInfo.updatedAt}</span>
            </div>
          </CardContent>
        </Card>
      );

    default:
      return null;
  }
}
