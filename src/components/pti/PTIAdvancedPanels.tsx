/**
 * PhysioTrace™ Advanced Panels — 10 new sub-panels for PhysioTrace™ extensions.
 * Non-diagnostic. Trajectory-first. UA color scheme. Dark glassy aesthetic.
 */

import { TrendingUp, TrendingDown, Minus, ArrowRight, Shield, CheckCircle, AlertTriangle } from 'lucide-react';
import { TCEResult } from '@/services/pti/ptiAdvancedServices';
import { PMDResult } from '@/services/pti/ptiAdvancedServices';
import { ACIResult } from '@/services/pti/ptiAdvancedServices';
import { CLTResult } from '@/services/pti/ptiAdvancedServices';
import { RTEResult } from '@/services/pti/ptiAdvancedServices';
import { TrajectoryModeResult } from '@/services/pti/ptiAdvancedServices';
import { PopulationFieldResult } from '@/services/pti/ptiAdvancedServices';
import { ContextualLoadResult } from '@/services/pti/ptiContextualLoad';
import { ContextualInput } from '@/services/pti/ptiContextualLoad';
import { PTIState } from '@/services/pti/ptiReasoningEngine';
import { PREFERRED_TERMS, getDisclaimer, getLanguageAuditReport } from '@/services/pti/ptiLanguageGuardrails';
import { PTIContextForm } from './PTIContextForm';
import { applyContextualLoad } from '@/services/pti/ptiContextualLoad';

const NAVY = 'hsl(210, 100%, 13%)';
const GOLD = 'hsl(45, 100%, 42%)';

const GlassCard = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: GOLD }}>{title}</h3>
    {children}
    <p className="text-[10px] text-muted-foreground italic border-t border-border pt-3 mt-4">{getDisclaimer()}</p>
  </div>
);

const StateBadge = ({ label, color }: { label: string; color: string }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold" style={{ backgroundColor: color + '22', color, border: `1.5px solid ${color}` }}>
    {label}
  </span>
);

const stateColor = (variant: 'good' | 'warn' | 'critical') =>
  variant === 'good' ? '#22c55e' : variant === 'warn' ? '#f59e0b' : '#ef4444';

// 1. Trajectory Confidence Envelope
export function TrajectoryConfidencePanel({ tceResult }: { tceResult: TCEResult }) {
  const variant = tceResult.state === 'Wide' ? 'good' : tceResult.state === 'Narrowing' ? 'warn' : 'critical';
  const color = stateColor(variant);
  const arcWidths = { Wide: [100, 80, 60], Narrowing: [80, 60, 40], Constrained: [50, 35, 20] };
  const widths = arcWidths[tceResult.state];

  return (
    <GlassCard title="Trajectory Confidence Envelope™">
      <div className="flex flex-col items-center gap-4">
        <svg viewBox="0 0 200 110" className="w-48 h-28">
          {widths.map((w, i) => (
            <path key={i} d={`M ${100 - w / 2} 100 A ${w / 2} ${w / 2} 0 0 1 ${100 + w / 2} 100`}
              fill="none" stroke={color} strokeWidth={2.5} opacity={1 - i * 0.25} />
          ))}
          <circle cx="100" cy="100" r="4" fill={color} />
        </svg>
        <StateBadge label={tceResult.state} color={color} />
        <p className="text-sm text-foreground text-center">{tceResult.narrative}</p>
      </div>
    </GlassCard>
  );
}

// 2. Physiological Memory Depth
export function PhysiologicalMemoryPanel({ pmdResult }: { pmdResult: PMDResult }) {
  const variant = pmdResult.state === 'Shallow' ? 'good' : pmdResult.state === 'Moderate' ? 'warn' : 'critical';
  const color = stateColor(variant);
  const depthPct = pmdResult.state === 'Shallow' ? 25 : pmdResult.state === 'Moderate' ? 55 : 85;

  return (
    <GlassCard title="Physiological Memory Depth™">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <StateBadge label={pmdResult.state} color={color} />
          <span className="text-xs text-muted-foreground">Accumulated Load Influence</span>
        </div>
        <div className="w-full h-6 rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${depthPct}%`, backgroundColor: color }} />
        </div>
        <p className="text-sm text-foreground">{pmdResult.narrative}</p>
      </div>
    </GlassCard>
  );
}

// 3. Adaptive Cost
export function AdaptiveCostPanel({ aciResult }: { aciResult: ACIResult }) {
  const variant = aciResult.state === 'Low Adaptive Cost' ? 'good' : aciResult.state === 'Rising Adaptive Cost' ? 'warn' : 'critical';
  const color = stateColor(variant);

  return (
    <GlassCard title="Adaptive Cost Index™">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-32 h-16">
          <svg viewBox="0 0 120 65" className="w-full h-full">
            <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="#374151" strokeWidth={8} strokeLinecap="round" />
            <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke={color} strokeWidth={8} strokeLinecap="round"
              strokeDasharray={`${variant === 'good' ? 50 : variant === 'warn' ? 100 : 157} 157`} />
          </svg>
        </div>
        <StateBadge label={aciResult.state} color={color} />
        <p className="text-sm text-foreground text-center">{aciResult.narrative}</p>
      </div>
    </GlassCard>
  );
}

// 4. Cross-System Load Translation
export function CrossSystemLoadPanel({ cltResult }: { cltResult: CLTResult }) {
  return (
    <GlassCard title="Cross-System Load Translation™">
      {cltResult.vectors.length === 0 ? (
        <p className="text-sm text-foreground text-center py-4">{cltResult.summary}</p>
      ) : (
        <div className="space-y-3">
          {cltResult.vectors.map((v, i) => {
            const color = stateColor(v.intensity === 'low' ? 'good' : v.intensity === 'moderate' ? 'warn' : 'critical');
            return (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2 bg-muted/50">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span style={{ color }}>{v.fromDomain}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span style={{ color }}>{v.toDomain}</span>
                  <span className="ml-auto text-[10px] uppercase px-2 py-0.5 rounded-full" style={{ backgroundColor: color + '22', color }}>{v.intensity}</span>
                </div>
                <p className="text-xs text-foreground">{v.narrative}</p>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground text-center">{cltResult.summary}</p>
        </div>
      )}
    </GlassCard>
  );
}

// 5. Threshold Events
export function ThresholdEventsPanel({ rteResult }: { rteResult: RTEResult }) {
  const severityColor = (s: string) => s === 'minor' ? '#22c55e' : s === 'moderate' ? '#f59e0b' : '#ef4444';
  return (
    <GlassCard title="Reversibility Threshold Events™">
      {rteResult.events.length === 0 ? (
        <div className="text-center py-4">
          <CheckCircle className="h-8 w-8 mx-auto mb-2" style={{ color: '#22c55e' }} />
          <p className="text-sm text-foreground">{rteResult.summary}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rteResult.events.map((e, i) => {
            const color = severityColor(e.severity);
            return (
              <div key={i} className="flex items-start gap-3 rounded-lg border border-border p-3 bg-muted/50">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" style={{ color }} />
                <div className="space-y-1">
                  <p className="text-xs text-foreground">{e.description}</p>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: color + '22', color }}>{e.severity}</span>
                </div>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground text-center italic">{rteResult.summary}</p>
        </div>
      )}
    </GlassCard>
  );
}

// 6. Trajectory Mode
export function TrajectoryModePanel({ modeResult }: { modeResult: TrajectoryModeResult }) {
  const modeColors: Record<string, string> = {
    Exploratory: '#22c55e', Compensatory: '#f59e0b', Committed: '#3b82f6', Constrained: '#ef4444',
  };
  const color = modeColors[modeResult.mode] || GOLD;
  const ModeIcon = modeResult.mode === 'Exploratory' ? TrendingUp : modeResult.mode === 'Committed' ? TrendingUp : modeResult.mode === 'Compensatory' ? Minus : TrendingDown;

  return (
    <GlassCard title="Trajectory Mode State™">
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="rounded-full p-6" style={{ backgroundColor: color + '15', border: `2px solid ${color}` }}>
          <ModeIcon className="h-10 w-10" style={{ color }} />
        </div>
        <span className="text-2xl font-bold" style={{ color }}>{modeResult.mode}</span>
        <p className="text-sm text-foreground text-center max-w-sm">{modeResult.narrative}</p>
      </div>
    </GlassCard>
  );
}

// 7. Contextual Load
export function ContextualLoadPanel({ ptiState, contextualInput, setContextualInput }: {
  ptiState: PTIState;
  contextualInput: ContextualInput;
  setContextualInput: (input: ContextualInput) => void;
}) {
  const result = applyContextualLoad(ptiState, contextualInput);
  return (
    <GlassCard title="Contextual Load Awareness™">
      <PTIContextForm value={contextualInput} onChange={setContextualInput} />
      {result.hasContext && (
        <div className="rounded-lg border border-border p-3 mt-4 space-y-2 bg-muted/50">
          <p className="text-xs font-semibold" style={{ color: GOLD }}>Anchored Interpretation</p>
          <p className="text-sm text-foreground">{result.anchoredInterpretation}</p>
          <p className="text-xs text-muted-foreground italic">{result.contextNarrative}</p>
        </div>
      )}
    </GlassCard>
  );
}

// 8. Trajectory Literacy
export function TrajectoryLiteracyPanel({ ptiState }: { ptiState: PTIState }) {
  const cards = [
    {
      title: 'Understanding Direction',
      metaphor: 'Think of trajectory like navigation. Your system has a heading. It may be steady, shifting, or correcting course.',
      contextual: ptiState.direction === 'improving'
        ? 'Currently, your system is moving favorably, like favorable winds.'
        : ptiState.direction === 'drifting'
        ? 'Currently, the system is drifting, like a gradual current shift.'
        : 'Currently, the system holds steady, like calm waters.',
    },
    {
      title: 'Understanding Reserves',
      metaphor: 'Reserves are like an energy budget. Your system spends and replenishes capacity continuously.',
      contextual: ptiState.reserveState === 'adequate'
        ? 'Your energy budget is balanced, spending and replenishing at a sustainable rate.'
        : ptiState.reserveState === 'depleting'
        ? 'Your energy budget is running a deficit. Spending outpaces replenishment.'
        : 'Your energy budget is under some strain. Replenishment is not fully keeping pace.',
    },
    {
      title: 'Understanding Recovery',
      metaphor: 'Recovery is the system\'s ability to bounce back. Like a spring. Some return quickly, others take more time.',
      contextual: ptiState.adaptationEffort === 'low'
        ? 'Recovery is efficient. The system springs back with minimal delay.'
        : 'Recovery requires increasing effort. The system takes more time to return to baseline.',
    },
  ];

  return (
    <GlassCard title="Trajectory Literacy™">
      <p className="text-xs text-muted-foreground italic mb-3">
        Progressive education. Learn to interpret trajectory, velocity, and recovery through everyday metaphors.
      </p>
      <div className="space-y-3">
        {cards.map((card, i) => (
          <div key={i} className="rounded-lg border border-border p-3 space-y-1.5 bg-muted/50">
            <h4 className="text-xs font-bold text-foreground">{card.title}</h4>
            <p className="text-xs text-foreground">{card.metaphor}</p>
            <p className="text-xs" style={{ color: GOLD }}>{card.contextual}</p>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// 9. Population Fields
export function PopulationFieldsPanel({ populationResult }: { populationResult: PopulationFieldResult }) {
  const color = populationResult.systemReadiness === 'High Readiness' ? '#22c55e'
    : populationResult.systemReadiness === 'Moderate Readiness' ? '#f59e0b' : '#ef4444';

  return (
    <GlassCard title="Population Trajectory Fields™">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground uppercase tracking-wide">System Readiness</span>
          <StateBadge label={populationResult.systemReadiness} color={color} />
        </div>
        <p className="text-sm text-foreground">{populationResult.cohortNarrative}</p>
        <div className="rounded-lg border border-border p-3 bg-muted/50">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] text-muted-foreground">{populationResult.aggregationNote}</p>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

// 10. Language Governance
export function LanguageGovernancePanel() {
  const report = getLanguageAuditReport();
  return (
    <GlassCard title="Language Governance™">
      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-bold text-red-400 mb-2 uppercase tracking-wide">Forbidden Terms ({report.forbiddenCount})</h4>
          <div className="flex flex-wrap gap-1">
            {report.forbiddenTerms.slice(0, 20).map(t => (
              <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-800/50">{t}</span>
            ))}
            {report.forbiddenCount > 20 && <span className="text-[10px] text-muted-foreground">+{report.forbiddenCount - 20} more</span>}
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold text-green-400 mb-2 uppercase tracking-wide">Preferred Terms ({report.preferredCount})</h4>
          <div className="flex flex-wrap gap-1">
            {report.preferredTerms.map(t => (
              <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-green-900/30 text-green-400 border border-green-800/50">{t}</span>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border p-3 bg-muted/50">
          <p className="text-xs text-foreground">
            <strong className="text-foreground">Enforcement:</strong> All PhysioTrace™ outputs are passed through <code className="text-xs text-blue-400">sanitizeNarrative()</code> which replaces any forbidden term with <code className="text-xs text-muted-foreground">[term removed]</code>. 
            This ensures zero diagnostic language reaches the user interface.
          </p>
        </div>
        <div className="rounded-lg border border-border p-3 bg-muted/50">
          <p className="text-xs text-foreground">
             <strong className="text-foreground">Category Enforcement:</strong> If PhysioTrace™ is compared to wearables, AI health tools, or diagnostics:
             <em className="block mt-1" style={{ color: GOLD }}>"PhysioTrace™ operates in a different category. It focuses on trajectory and system movement, not measurement or diagnosis."</em>
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
