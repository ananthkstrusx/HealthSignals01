/**
 * PhysioTrace™ Overview Panel
 * Dark glassy card with trajectory visualization
 */

import { ArrowUp, ArrowDown, ArrowRight, Minus } from 'lucide-react';
import { PTIState } from '@/services/pti/ptiReasoningEngine';
import { getUserExplanation, getDirectionMetaphor } from '@/services/pti/ptiLanguageGuardrails';

const NAVY = 'hsl(210, 100%, 13%)';
const GOLD = 'hsl(45, 100%, 42%)';

const DIRECTION_CONFIG = {
  improving: { icon: ArrowUp, color: '#22c55e', label: 'Improving' },
  drifting: { icon: ArrowDown, color: '#f97316', label: 'Drifting' },
  stabilizing: { icon: ArrowRight, color: '#eab308', label: 'Stabilizing' },
};

const VELOCITY_LABEL = { slow: 'Slow', moderate: 'Moderate', accelerating: 'Accelerating' };

interface Props {
  ptiState: PTIState;
  hasData: boolean;
}

export function PTIOverviewPanel({ ptiState, hasData }: Props) {
  const dirConfig = DIRECTION_CONFIG[ptiState.direction];
  const DirIcon = dirConfig.icon;

  return (
<div className="rounded-xl border border-border p-5 space-y-5 bg-card">
      {/* Title */}
      <h2 className="text-lg font-bold text-foreground">Trajectory Overview</h2>

      {!hasData && (
        <div className="text-center py-6">
          <Minus className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-foreground text-sm">Awaiting sufficient observations to surface trajectory patterns.</p>
        </div>
      )}

      {hasData && (
        <>
          {/* Direction + Velocity + Adaptation */}
          <div className="grid grid-cols-3 gap-3">
            <StatusCard label="System Direction" value={dirConfig.label} color={dirConfig.color} icon={<DirIcon className="h-5 w-5" style={{ color: dirConfig.color }} />} />
            <StatusCard label="Velocity" value={VELOCITY_LABEL[ptiState.velocity]} color={ptiState.velocity === 'accelerating' ? '#f97316' : ptiState.velocity === 'moderate' ? '#eab308' : '#22c55e'} />
            <StatusCard label="Adaptation Effort" value={ptiState.adaptationEffort.charAt(0).toUpperCase() + ptiState.adaptationEffort.slice(1)} color={ptiState.adaptationEffort === 'high' ? '#f97316' : ptiState.adaptationEffort === 'moderate' ? '#eab308' : '#22c55e'} />
          </div>

          {/* Curved trajectory visualization */}
          <div className="relative h-24 rounded-lg overflow-hidden bg-muted/50">
            <svg viewBox="0 0 400 80" className="w-full h-full" preserveAspectRatio="none">
              {/* Time axis */}
              <line x1="30" y1="70" x2="370" y2="70" stroke="hsl(220, 15%, 25%)" strokeWidth="1" />
              {/* Trajectory curve */}
              <path
                d={ptiState.direction === 'improving'
                  ? 'M30,55 Q120,50 200,40 Q280,30 370,20'
                  : ptiState.direction === 'drifting'
                    ? 'M30,30 Q120,35 200,45 Q280,55 370,60'
                    : 'M30,40 Q120,42 200,40 Q280,38 370,40'}
                fill="none"
                stroke={dirConfig.color}
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Direction arrow at end */}
              <circle cx="370" cy={ptiState.direction === 'improving' ? 20 : ptiState.direction === 'drifting' ? 60 : 40} r="4" fill={dirConfig.color} />
              {/* Labels */}
              <text x="35" y="66" fill="rgba(255,255,255,0.7)" fontSize="8">Past</text>
              <text x="350" y="66" fill="rgba(255,255,255,0.7)" fontSize="8">Now</text>
            </svg>
          </div>

          {/* Narrative */}
          <div className="rounded-lg p-4 bg-muted/50" style={{ borderLeft: `3px solid ${GOLD}` }}>
            <p className="text-foreground text-sm leading-relaxed">{ptiState.narrative}</p>
          </div>

          {/* Consumer metaphor */}
          <div className="rounded-lg p-3 bg-muted/50">
            <p className="text-xs text-foreground italic">{getUserExplanation(ptiState)}</p>
            <p className="text-xs text-muted-foreground mt-1 italic">{getDirectionMetaphor(ptiState)}</p>
          </div>
        </>
      )}
    </div>
  );
}

function StatusCard({ label, value, color, icon }: { label: string; value: string; color: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg p-3 text-center bg-muted/50 border border-border">
      {icon && <div className="flex justify-center mb-1">{icon}</div>}
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-bold mt-0.5" style={{ color }}>{value}</p>
    </div>
  );
}
