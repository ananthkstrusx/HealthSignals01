/**
 * PhysioTrace™ Sub-Panels: IDI, Paths, Reserve, Reversibility, Action Guidance
 * Dark glassy aesthetic, United Airlines colors, no diagnostic language.
 */

import { ArrowUpRight, ArrowRight, ArrowDownRight, Shield, Zap, Clock, Lightbulb } from 'lucide-react';
import { IDIResult, IDIState } from '@/services/pti/intentDriftService';
import { TrajectoryPath } from '@/services/pti/trajectorySimulationService';
import { PTIState } from '@/services/pti/ptiReasoningEngine';
import { getDisclaimer, getUserExplanation } from '@/services/pti/ptiLanguageGuardrails';

const GOLD = 'hsl(45, 100%, 42%)';

// ============ Intent Drift Panel ============
const IDI_COLORS: Record<IDIState, string> = {
  'Stable': '#22c55e',
  'Mild Drift': '#eab308',
  'Accelerating Drift': '#f97316',
  'Constrained Drift': '#ef4444',
};

export function IntentDriftPanel({ idiResult }: { idiResult: IDIResult }) {
  const color = IDI_COLORS[idiResult.state];
  return (
    <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
      <h2 className="text-lg font-bold text-foreground">Intent Drift Index™</h2>

      {/* State Badge */}
      <div className="flex justify-center">
        <div className="rounded-full px-6 py-3 text-center" style={{ backgroundColor: `${color}20`, border: `2px solid ${color}` }}>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Current State</p>
          <p className="text-lg font-bold mt-0.5" style={{ color }}>{idiResult.state}</p>
        </div>
      </div>

      {/* Narrative sections */}
      <NarrativeCard title="Direction" text={idiResult.narrative} />
      <NarrativeCard title="Time Context" text={idiResult.timeContext} />
      <NarrativeCard title="Adaptation" text={idiResult.adaptationContext} />
      <NarrativeCard title="Reserves" text={idiResult.reserveContext} />
    </div>
  );
}

// ============ Trajectory Paths Panel ============
const PATH_ICONS = {
  'arrow-right': ArrowRight,
  'arrow-up-right': ArrowUpRight,
  'arrow-down-right': ArrowDownRight,
};
const PATH_COLORS = { amber: '#eab308', green: '#22c55e', 'red-orange': '#f97316' };

export function TrajectoryPathsPanel({ trajectories }: { trajectories: TrajectoryPath[] }) {
  return (
    <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
      <h2 className="text-lg font-bold text-foreground">Possible Physiological Paths</h2>
      <p className="text-xs text-muted-foreground">These represent possible trajectories, not outcomes.</p>

      <div className="space-y-3">
        {trajectories.map((path) => {
          const Icon = PATH_ICONS[path.icon];
          const color = PATH_COLORS[path.color];
          return (
            <div key={path.id} className="rounded-lg p-4 space-y-2 bg-muted/50 border border-border" style={{ borderLeft: `3px solid ${color}` }}>
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5" style={{ color }} />
                <span className="text-sm font-bold text-foreground">{path.label}</span>
                <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: `${color}20`, color }}>
                  {path.timeHorizon}
                </span>
              </div>
              <p className="text-sm text-foreground leading-relaxed">{path.narrative}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Shield className="h-3 w-3" />
                <span>Reversibility: <span style={{ color }}>{path.reversibility}</span></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============ Reserve Status Panel ============
const RESERVE_CONFIG = {
  adequate: { color: '#22c55e', label: 'Adequate', bar: 80 },
  strained: { color: '#eab308', label: 'Strained', bar: 50 },
  depleting: { color: '#f97316', label: 'Depleting', bar: 25 },
};

export function ReserveStatusPanel({ ptiState }: { ptiState: PTIState }) {
  const config = RESERVE_CONFIG[ptiState.reserveState];
  return (
    <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
      <h2 className="text-lg font-bold text-foreground">Reserve Status</h2>

      <div className="flex items-center gap-3">
        <Zap className="h-6 w-6" style={{ color: config.color }} />
        <div className="flex-1">
          <p className="text-sm font-bold text-foreground">{config.label}</p>
          <p className="text-xs text-muted-foreground">Capacity • Buffering • Replenishment</p>
        </div>
      </div>

      {/* Reserve bar */}
      <div className="rounded-full h-3 overflow-hidden bg-muted">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${config.bar}%`, backgroundColor: config.color }} />
      </div>

      <NarrativeCard title="Reserve Dynamics" text={
        ptiState.reserveState === 'adequate'
          ? 'Physiological reserves are being replenished at a rate that matches or exceeds current demand. The system has buffering capacity for additional load.'
          : ptiState.reserveState === 'strained'
            ? 'Reserves are being drawn upon to meet current demand. The balance between load and recovery is tightening. This trajectory often stabilizes when recovery exceeds load.'
            : 'Reserves are being used faster than replenished. The system is committing deeper resources to sustain current function. Load adjustment may widen the recovery window.'
      } />

      {/* Compensation indicator */}
      <div className="rounded-lg p-3 flex items-center gap-2 bg-muted/50">
        <Clock className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-xs text-muted-foreground">Compensation Pattern</p>
          <p className="text-sm font-semibold text-foreground capitalize">{ptiState.compensation}</p>
        </div>
      </div>
    </div>
  );
}

// ============ Reversibility Panel ============
const REV_CONFIG = {
  open: { color: '#22c55e', label: 'Open', desc: 'The current trajectory is fully reversible. The system retains sufficient flexibility to change course with behavioral or environmental adjustment.' },
  narrowing: { color: '#eab308', label: 'Narrowing', desc: 'The reversibility window is narrowing. The system is committing resources that reduce future flexibility. Earlier intervention preserves more options.' },
  closing: { color: '#f97316', label: 'Closing', desc: 'The reversibility window is closing. The system has committed significant resources to its current trajectory. Immediate load reduction is needed to preserve remaining flexibility.' },
};

export function ReversibilityPanel({ ptiState }: { ptiState: PTIState }) {
  const config = REV_CONFIG[ptiState.reversibility];
  return (
    <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
      <h2 className="text-lg font-bold text-foreground">Reversibility Window</h2>

      {/* Visual indicator */}
      <div className="flex justify-center py-4">
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 120 120" className="w-full h-full">
            <circle cx="60" cy="60" r="50" fill="none" stroke="hsl(220, 15%, 18%)" strokeWidth="8" />
            <circle
              cx="60" cy="60" r="50" fill="none"
              stroke={config.color}
              strokeWidth="8"
              strokeDasharray={`${ptiState.reversibility === 'open' ? 280 : ptiState.reversibility === 'narrowing' ? 180 : 80} 314`}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-lg font-bold" style={{ color: config.color }}>{config.label}</p>
          </div>
        </div>
      </div>

      <NarrativeCard title="Window Status" text={config.desc} />
    </div>
  );
}

// ============ Action Guidance Panel ============
export function ActionGuidancePanel({ ptiState }: { ptiState: PTIState }) {
  const prompts = getGuidancePrompts(ptiState);
  return (
    <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
      <h2 className="text-lg font-bold text-foreground">Contextual Awareness</h2>
      <p className="text-xs text-muted-foreground">Non-prescriptive reflections based on current trajectory patterns.</p>

      <div className="space-y-3">
        {prompts.map((prompt, i) => (
          <div key={i} className="rounded-lg p-4 flex gap-3 bg-muted/50 border border-border">
            <Lightbulb className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: GOLD }} />
            <div>
              <p className="text-sm text-foreground font-medium">{prompt.title}</p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{prompt.text}</p>
            </div>
          </div>
        ))}
      </div>

      {/* User explanation */}
      <div className="rounded-lg p-3 mt-2 bg-muted/50" style={{ borderLeft: `3px solid ${GOLD}` }}>
        <p className="text-xs text-foreground italic">{getUserExplanation(ptiState)}</p>
      </div>

      {/* Disclaimer */}
      <p className="text-[10px] text-muted-foreground text-center italic mt-2">{getDisclaimer()}</p>
    </div>
  );
}

// === Helpers ===
function NarrativeCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-lg p-3 bg-muted/50 border border-border">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{title}</p>
      <p className="text-sm text-foreground leading-relaxed">{text}</p>
    </div>
  );
}

function getGuidancePrompts(ptiState: PTIState): { title: string; text: string }[] {
  const prompts: { title: string; text: string }[] = [];

  // Load vs recovery
  if (ptiState.reserveState === 'depleting' || ptiState.reserveState === 'strained') {
    prompts.push({
      title: 'Load & Recovery Balance',
      text: 'This trajectory often stabilizes when recovery exceeds load. Consider whether current demands allow sufficient restoration time.',
    });
  }

  // Adaptation effort
  if (ptiState.adaptationEffort === 'high') {
    prompts.push({
      title: 'Adaptation Effort',
      text: 'The system is investing significant effort to maintain function. Periods of reduced demand may allow the system to redirect effort toward reserve replenishment.',
    });
  }

  // Direction awareness
  if (ptiState.direction === 'drifting') {
    prompts.push({
      title: 'Directional Awareness',
      text: 'The system is moving away from its baseline trajectory. This drift is a signal of changing conditions, not necessarily a negative outcome. Awareness itself is the first step.',
    });
  }

  // Reversibility
  if (ptiState.reversibility === 'narrowing' || ptiState.reversibility === 'closing') {
    prompts.push({
      title: 'Reversibility Reflection',
      text: 'The window for trajectory change is narrowing. Earlier adjustments tend to preserve more options than delayed ones.',
    });
  }

  // Always include a positive reflection
  prompts.push({
    title: 'System Resilience',
    text: ptiState.direction === 'improving'
      ? 'The system demonstrates adaptive resilience. Continuing supportive conditions strengthens this trajectory.'
      : 'Every physiological system has inherent adaptive capacity. The trajectory reflects current conditions, which are within your awareness to influence.',
  });

  return prompts;
}
