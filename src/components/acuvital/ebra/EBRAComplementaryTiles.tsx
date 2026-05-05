/**
 * EBRA Complementary Tiles Navigator
 * 
 * Sub-tile navigator for the 12 EBRA-complementary techniques:
 * - MRI (Micro-Recovery Index)
 * - VRS (Vascular Reactivity Score)
 * - NRI (Nighttime Recovery Intelligence)
 * - RDT (Reserve Depletion Trajectory)
 * - PAI (Perfusion Asymmetry Index)
 * - F-CRC (Framingham-Informed CV Risk Context)
 * - MDC (Metabolic Dysregulation Context)
 * - RSC (Renal Stress Context)
 * - LSC (Liver Stress Context)
 * - PLC (Pulmonary Load Context)
 * - MENO (Menopause Transition Risk)
 * - ANDRO (Androgen Reserve Depletion)
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, 
  Heart, 
  Moon, 
  TrendingDown, 
  GitBranch,
  HeartPulse,
  Zap,
  Droplets,
  FlaskConical,
  Wind,
  Flower2,
  Shield,
  ChevronRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useProfile } from '@/contexts/ProfileContext';
import { MicroRecoveryPanel } from './panels/MicroRecoveryPanel';
import { VascularReactivityPanel } from './panels/VascularReactivityPanel';
import { NighttimeRecoveryPanel } from './panels/NighttimeRecoveryPanel';
import { ReserveDepletionPanel } from './panels/ReserveDepletionPanel';
import { PerfusionAsymmetryPanel } from './panels/PerfusionAsymmetryPanel';
import { FraminghamContextPanel } from './panels/FraminghamContextPanel';
import { MetabolicDysregulationPanel } from './panels/MetabolicDysregulationPanel';
import { RenalStressPanel } from './panels/RenalStressPanel';
import { LiverStressPanel } from './panels/LiverStressPanel';
import { PulmonaryLoadPanel } from './panels/PulmonaryLoadPanel';
import { MenopauseTransitionPanel } from './panels/MenopauseTransitionPanel';
import { AndrogenReservePanel } from './panels/AndrogenReservePanel';

type EBRATileId = 'mri' | 'vrs' | 'nri' | 'rdt' | 'pai' | 'fcrc' | 'mdc' | 'rsc' | 'lsc' | 'plc' | 'meno' | 'andro';

interface EBRATile {
  id: EBRATileId;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ElementType;
  tooltip: string;
  isNew?: boolean;
  genderFilter?: 'male' | 'female';
}

const EBRA_TILES: EBRATile[] = [
  { id: 'mri', label: 'Micro-Recovery Index', shortLabel: 'MRI', description: 'Recovery Capacity', icon: Activity, tooltip: 'Measures how quickly the body returns to baseline after micro-perturbations. Detected via heart rate recovery patterns and autonomic rebound signals across multiple sessions.', isNew: true },
  { id: 'vrs', label: 'Vascular Reactivity Score', shortLabel: 'VRS', description: 'Vascular Reactivity', icon: Heart, tooltip: 'Assesses vascular wall responsiveness to autonomic stimuli. Detected via pulse waveform morphology changes and peripheral vascular tone shifts.', isNew: true },
  { id: 'nri', label: 'Nighttime Recovery Intelligence', shortLabel: 'NRI', description: 'Nighttime Recovery', icon: Moon, tooltip: 'Evaluates nocturnal recovery quality and parasympathetic reactivation. Detected via sleep-window HRV patterns and circadian autonomic transitions.', isNew: true },
  { id: 'rdt', label: 'Reserve Depletion Trajectory', shortLabel: 'RDT', description: 'Reserve Depletion', icon: TrendingDown, tooltip: 'Tracks whether the body\'s adaptive buffer is shrinking over time. Detected via longitudinal reserve consumption patterns across 3+ days of scans.', isNew: true },
  { id: 'pai', label: 'Perfusion Asymmetry Index', shortLabel: 'PAI', description: 'Asymmetry Watch', icon: GitBranch, tooltip: 'Identifies asymmetric perfusion distribution between vascular territories. Detected via bilateral facial ROI chromatic divergence and pulse transit differentials.', isNew: true },
  { id: 'fcrc', label: 'Framingham-Informed Context', shortLabel: 'F-CRC', description: 'CV Risk Context', icon: HeartPulse, tooltip: 'Contextualizes cardiovascular load using Framingham-informed pattern mapping. Detected via age, resting hemodynamics, and metabolic context signals.', isNew: true },
  { id: 'mdc', label: 'Metabolic Dysregulation Context', shortLabel: 'MDC', description: 'Metabolic Flexibility', icon: Zap, tooltip: 'Observes metabolic flexibility and insulin sensitivity context. Detected via postural hemodynamic shifts, autonomic variability, and facial adiposity indicators.', isNew: true },
  { id: 'rsc', label: 'Renal Stress Context', shortLabel: 'RSC', description: 'Renal Load', icon: Droplets, tooltip: 'Observes sustained cardio-renal load patterns. Detected via fluid retention indicators, autonomic strain markers, and periorbital vascular changes.', isNew: true },
  { id: 'lsc', label: 'Liver Stress Context', shortLabel: 'LSC', description: 'Hepatic Load', icon: FlaskConical, tooltip: 'Observes metabolic and hepatic load patterns. Detected via facial chromatic shifts, scleral coloration changes, and metabolic load indicators.', isNew: true },
  { id: 'plc', label: 'Pulmonary Load Context', shortLabel: 'PLC', description: 'Pulmonary Load', icon: Wind, tooltip: 'Observes pulmonary load and respiratory efficiency. Detected via respiratory rate variability, SpO2 consistency, and autonomic-respiratory coupling.', isNew: true },
  { id: 'meno', label: 'Menopause Transition', shortLabel: 'MENO', description: 'Transition Risk', icon: Flower2, tooltip: 'Infers menopausal transition likelihood and stage. Detected via vasomotor instability patterns, skin elasticity decay, circadian disruption, and autonomic variability over 21+ days.', isNew: true, genderFilter: 'female' },
  { id: 'andro', label: 'Androgen Reserve', shortLabel: 'ANDRO', description: 'Reserve Depletion', icon: Shield, tooltip: 'Assesses age-related androgen reserve depletion trajectory. Detected via jawline muscle tone decay, facial adiposity shifts, sleep quality patterns, and circadian alignment over 30+ days.', isNew: true, genderFilter: 'male' },
];

export function EBRAComplementaryTiles() {
  const [selectedTile, setSelectedTile] = useState<EBRATileId | null>(null);
  const { profileData } = useProfile();
  const gender = profileData?.gender?.toLowerCase();

  const visibleTiles = useMemo(() =>
    EBRA_TILES.filter(tile =>
      !tile.genderFilter || tile.genderFilter === gender
    ), [gender]);

  // Reset selection if the selected tile is no longer visible
  useEffect(() => {
    if (selectedTile && !visibleTiles.some(t => t.id === selectedTile)) {
      setSelectedTile(null);
    }
  }, [visibleTiles, selectedTile]);

  const renderSelectedPanel = () => {
    switch (selectedTile) {
      case 'mri': return <MicroRecoveryPanel />;
      case 'vrs': return <VascularReactivityPanel />;
      case 'nri': return <NighttimeRecoveryPanel />;
      case 'rdt': return <ReserveDepletionPanel />;
      case 'pai': return <PerfusionAsymmetryPanel />;
      case 'fcrc': return <FraminghamContextPanel />;
      case 'mdc': return <MetabolicDysregulationPanel />;
      case 'rsc': return <RenalStressPanel />;
      case 'lsc': return <LiverStressPanel />;
      case 'plc': return <PulmonaryLoadPanel />;
      case 'meno': return <MenopauseTransitionPanel />;
      case 'andro': return <AndrogenReservePanel />;
      default: return null;
    }
  };

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-lg text-united-navy dark:text-white">
                EBRA Complementary Analysis
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground dark:text-gray-400">
                Advanced physiological markers that inform early risk awareness
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="bg-united-gold/10 text-united-navy dark:text-united-gold border-united-gold/30">
            {visibleTiles.length} Techniques
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Tile Grid with Tooltips */}
        <TooltipProvider delayDuration={300}>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {visibleTiles.map((tile) => {
              const Icon = tile.icon;
              const isActive = selectedTile === tile.id;
              
              return (
                <Tooltip key={tile.id}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setSelectedTile(isActive ? null : tile.id)}
                      className={cn(
                        'relative flex flex-col items-center justify-center gap-1 px-2 py-3 rounded-lg text-xs font-medium transition-all min-h-[72px] border-2',
                        isActive
                          ? 'bg-united-navy text-white border-united-gold shadow-lg'
                          : 'bg-white dark:bg-united-navy/20 text-united-navy dark:text-white border-united-blue-light/30 dark:border-united-navy/50 hover:border-united-gold hover:shadow-md'
                      )}
                    >
                      {tile.isNew && (
                        <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 text-[8px] font-bold bg-united-gold text-united-navy rounded">
                          NEW
                        </span>
                      )}
                      <Icon className={cn(
                        'h-5 w-5 mb-1',
                        isActive ? 'text-united-gold' : 'text-united-gold'
                      )} />
                      <span className={cn(
                        'text-[10px] sm:text-xs font-semibold',
                        isActive ? 'text-white' : 'text-united-navy dark:text-white'
                      )}>
                        {tile.shortLabel}
                      </span>
                      <span className={cn(
                        'text-[8px] sm:text-[9px] text-center leading-tight',
                        isActive ? 'text-white/80' : 'text-muted-foreground dark:text-gray-400'
                      )}>
                        {tile.description}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent 
                    side="bottom" 
                    className="max-w-[280px] text-xs bg-united-navy text-white border-united-gold/30 p-3"
                  >
                    <p className="font-semibold text-united-gold mb-1">{tile.label}</p>
                    <p className="leading-relaxed">{tile.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>

        {/* Hint when no tile selected */}
        {!selectedTile && (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground dark:text-gray-400 bg-muted/30 dark:bg-united-navy/20 rounded-lg border border-dashed border-muted-foreground/20 dark:border-gray-600">
            <ChevronRight className="h-4 w-4" />
            <span>Select a technique above to view detailed analysis</span>
          </div>
        )}

        {/* Selected Panel */}
        {selectedTile && (
          <div className="mt-4">
            {renderSelectedPanel()}
          </div>
        )}

        {/* Strategic Truth */}
        <div className="pt-4 border-t border-muted/30 dark:border-gray-700">
          <p className="text-[10px] text-center text-muted-foreground dark:text-gray-400 italic">
            EBRA detects early strain — these twelve techniques tell you whether the body can still adapt, recover, rebalance, and reset.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default EBRAComplementaryTiles;
