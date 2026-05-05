/**
 * PhysioTrace™ Page
 * 
 * Non-diagnostic, non-clinical intelligence system.
 * Tile-grid navigation, United Airlines color scheme, no Radix tabs.
 */

import { useState, lazy, Suspense } from 'react';
import {
  Navigation, TrendingUp, Activity, GitBranch, Battery, RefreshCw, Compass,
  Layers, Clock, Gauge, ArrowLeftRight, AlertTriangle, Radio, MapPin, BookOpen, Users, Shield, ShieldCheck,
} from 'lucide-react';

const ConsentDashboard = lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePTIData } from '@/hooks/pti/usePTIData';
import { getDisclaimer } from '@/services/pti/ptiLanguageGuardrails';
import { PTIOverviewPanel } from '@/components/pti/PTIOverviewPanel';
import {
  IntentDriftPanel,
  TrajectoryPathsPanel,
  ReserveStatusPanel,
  ReversibilityPanel,
  ActionGuidancePanel,
} from '@/components/pti/PTISubPanels';
import {
  TrajectoryConfidencePanel,
  PhysiologicalMemoryPanel,
  AdaptiveCostPanel,
  CrossSystemLoadPanel,
  ThresholdEventsPanel,
  TrajectoryModePanel,
  ContextualLoadPanel,
  TrajectoryLiteracyPanel,
  PopulationFieldsPanel,
  LanguageGovernancePanel,
} from '@/components/pti/PTIAdvancedPanels';

type PTITileId =
  | 'overview' | 'idi' | 'paths' | 'reserves' | 'reversibility' | 'guidance'
  | 'tce' | 'pmd' | 'aci' | 'clt' | 'rte' | 'modes' | 'context' | 'literacy' | 'population' | 'language' | 'consent';

const PTI_TILES: { id: PTITileId; label: string; icon: React.ElementType; tooltip: string }[] = [
  { id: 'overview', label: 'Trajectory Overview', icon: TrendingUp, tooltip: 'Synthesizes direction, velocity, and adaptation effort from longitudinal vital trends. Detected via aggregate HRV slope, blood pressure trajectory, and TwinSphere stability signals over multiple sessions.' },
  { id: 'idi', label: 'Intent Drift Index', icon: Activity, tooltip: 'Tracks whether the body is committing toward a constrained or adaptive future. Detected via the composite of direction, velocity, reserve state, and compensation pattern over time.' },
  { id: 'paths', label: 'Multi-Trajectory Paths', icon: GitBranch, tooltip: 'Simulates possible physiological futures based on current trends. Generated from current direction, reserve state, and reversibility to project continuation, adaptive, and constrained paths.' },
  { id: 'reserves', label: 'Reserve Status', icon: Battery, tooltip: 'Measures how much adaptive capacity the body retains. Detected via recovery latency, HRV variability, and the balance between physiological load and replenishment over sessions.' },
  { id: 'reversibility', label: 'Reversibility Window', icon: RefreshCw, tooltip: 'Estimates how much flexibility remains to change the current trajectory. Derived from compensation pattern, direction, velocity, and reserve state interactions.' },
  { id: 'guidance', label: 'Action Guidance', icon: Compass, tooltip: 'Non-prescriptive reflections anchored to current trajectory patterns. Generated from reserve state, adaptation effort, direction, and reversibility to surface contextual awareness prompts.' },
  { id: 'tce', label: 'Confidence Envelope', icon: Layers, tooltip: 'Shows how certain the trajectory reading is. Derived from scan count, HRV consistency, and compensation stability across the observation window.' },
  { id: 'pmd', label: 'Memory Depth', icon: Clock, tooltip: 'Reveals how deeply past physiological load influences the current trajectory. Detected via accumulated reserve depletion patterns and recovery latency persistence over days.' },
  { id: 'aci', label: 'Adaptive Cost', icon: Gauge, tooltip: 'Measures the effort the body invests to maintain its current function. Detected via compensation strain, reserve draw rate, and autonomic effort signals.' },
  { id: 'clt', label: 'Cross-System Load', icon: ArrowLeftRight, tooltip: 'Maps how strain in one physiological domain transfers to another. Detected via correlated drift patterns across cardiovascular, autonomic, and metabolic signal clusters.' },
  { id: 'rte', label: 'Threshold Events', icon: AlertTriangle, tooltip: 'Surfaces moments where the system crossed a reversibility boundary. Detected via sudden shifts in reserve state, compensation failure events, or accelerating drift episodes.' },
  { id: 'modes', label: 'Trajectory Mode', icon: Radio, tooltip: 'Classifies the system\'s current operational state. Derived from the interaction of direction, reserve state, compensation, and velocity into Exploratory, Compensatory, Committed, or Constrained modes.' },
  { id: 'context', label: 'Contextual Load', icon: MapPin, tooltip: 'Anchors trajectory interpretation to external context like travel, timezone shifts, and work intensity. User-supplied inputs modulate narrative framing without overriding physiological signals.' },
  { id: 'literacy', label: 'Trajectory Literacy', icon: BookOpen, tooltip: 'Progressive education module using everyday metaphors. Translates direction, reserves, and recovery concepts into navigation and energy budget analogies personalized to current state.' },
  { id: 'population', label: 'Population Fields', icon: Users, tooltip: 'Positions individual trajectory within population-level readiness bands. Derived from aggregate reserve, compensation, and mode classification compared to cohort patterns.' },
  { id: 'language', label: 'Language Governance', icon: Shield, tooltip: 'Displays the vocabulary enforcement system protecting non-diagnostic integrity. Shows forbidden and preferred terms, and the regex-based sanitization pipeline applied to all outputs.' },
  { id: 'consent', label: 'Consent', icon: ShieldCheck, tooltip: 'Manage data access permissions. Grant, revoke, or review consent for physicians, nurses, and family members to view your PhysioTrace™ data.' },
];

const NAVY = 'hsl(210, 100%, 13%)';
const GOLD = 'hsl(45, 100%, 42%)';

export default function PTIPage() {
  const [activeTile, setActiveTile] = useState<PTITileId>('overview');
  const {
    ptiState, idiResult, trajectories, loading, hasData, scanCount,
    tceResult, pmdResult, aciResult, cltResult, rteResult, modeResult, populationResult,
    contextualInput, setContextualInput,
  } = usePTIData();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: GOLD }} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 rounded-lg" style={{ backgroundColor: NAVY }}>
          <Navigation className="h-6 w-6" style={{ color: GOLD }} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-united-navy dark:text-white">
            PhysioTrace™
          </h1>
          <p className="text-xs text-muted-foreground dark:text-white/70">
            PhysioTrace™ continuously maps physiological trajectories, powered by the proprietary PhysioFlux™ Engine • {scanCount > 0 ? `${scanCount} observations` : 'Awaiting data'}
          </p>
        </div>
      </div>

      {/* Tile Navigation Grid, 4x4 desktop, 2-col mobile */}
      <TooltipProvider delayDuration={300}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PTI_TILES.map((tile) => {
            const isActive = activeTile === tile.id;
            const Icon = tile.icon;
            return (
              <Tooltip key={tile.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setActiveTile(tile.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-4 text-center transition-all min-h-[80px] ${
                      isActive 
                        ? 'text-white' 
                        : 'text-united-navy dark:text-white border-border dark:border-white/20 dark:bg-white/5'
                    }`}
                    style={{
                      backgroundColor: isActive ? NAVY : undefined,
                      borderColor: isActive ? GOLD : undefined,
                    }}
                  >
                    <Icon className={`h-5 w-5 ${isActive ? '' : 'text-united-navy dark:text-white'}`} style={{ color: isActive ? GOLD : undefined }} />
                    <span className="text-xs font-semibold leading-tight">{tile.label}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  className="max-w-[280px] text-xs"
                  style={{ backgroundColor: NAVY, color: 'white', border: `1px solid ${GOLD}` }}
                >
                  <p className="font-semibold text-xs mb-1" style={{ color: GOLD }}>{tile.label}</p>
                  <p>{tile.tooltip}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>

      {/* Active Panel */}
      <div className="mt-4">
        {activeTile === 'overview' && <PTIOverviewPanel ptiState={ptiState} hasData={hasData} />}
        {activeTile === 'idi' && <IntentDriftPanel idiResult={idiResult} />}
        {activeTile === 'paths' && <TrajectoryPathsPanel trajectories={trajectories} />}
        {activeTile === 'reserves' && <ReserveStatusPanel ptiState={ptiState} />}
        {activeTile === 'reversibility' && <ReversibilityPanel ptiState={ptiState} />}
        {activeTile === 'guidance' && <ActionGuidancePanel ptiState={ptiState} />}
        {activeTile === 'tce' && <TrajectoryConfidencePanel tceResult={tceResult} />}
        {activeTile === 'pmd' && <PhysiologicalMemoryPanel pmdResult={pmdResult} />}
        {activeTile === 'aci' && <AdaptiveCostPanel aciResult={aciResult} />}
        {activeTile === 'clt' && <CrossSystemLoadPanel cltResult={cltResult} />}
        {activeTile === 'rte' && <ThresholdEventsPanel rteResult={rteResult} />}
        {activeTile === 'modes' && <TrajectoryModePanel modeResult={modeResult} />}
        {activeTile === 'context' && <ContextualLoadPanel ptiState={ptiState} contextualInput={contextualInput} setContextualInput={setContextualInput} />}
        {activeTile === 'literacy' && <TrajectoryLiteracyPanel ptiState={ptiState} />}
        {activeTile === 'population' && <PopulationFieldsPanel populationResult={populationResult} />}
        {activeTile === 'language' && <LanguageGovernancePanel />}
        {activeTile === 'consent' && (
          <Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading...</div>}>
            <ConsentDashboard />
          </Suspense>
        )}
      </div>

      {/* Regulatory Disclaimer */}
      <div className="rounded-lg border p-3 mt-6" style={{ borderColor: GOLD, backgroundColor: 'hsl(210, 100%, 13%, 0.05)' }}>
        <p className="text-xs text-muted-foreground dark:text-white/70 italic text-center">
          {getDisclaimer()}
        </p>
      </div>
    </div>
  );
}
