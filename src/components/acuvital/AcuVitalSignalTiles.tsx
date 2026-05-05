/**
 * AcuVital Signal Tiles
 * 
 * Signal Quality sub-panels as interactive tiles
 * United Airlines themed with responsive grid
 */

import React, { useState } from 'react';
import { 
  BarChart3, Settings2, Sliders, Shield, Bug, 
  Signal, Layers, LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

// SQI components migrated to acuvital namespace
import { SQIMetricsCard } from '@/components/acuvital/sqi/SQIMetricsCard';
import { SmoothingConfigPanel } from '@/components/acuvital/sqi/SmoothingConfigPanel';
import { GuardrailsPanel } from '@/components/acuvital/sqi/GuardrailsPanel';
import { DiagnosticsPanel } from '@/components/acuvital/sqi/DiagnosticsPanel';
import { StabilizationPanel } from '@/components/acuvital/sqi/StabilizationPanel';
import { AccuracyDashboard } from '@/components/acuvital/accuracy/AccuracyDashboard';

export type SignalTileId = 
  | 'overview' 
  | 'features' 
  | 'calibration' 
  | 'smoothing' 
  | 'guardrails'
  | 'diagnostics'
  | 'stabilization'
  | 'accuracy';

interface SubTileConfig {
  id: SignalTileId;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

const signalTiles: SubTileConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'SQI',
    description: 'Signal quality metrics',
    icon: BarChart3,
  },
  {
    id: 'smoothing',
    label: 'Smoothing',
    shortLabel: 'EMA',
    description: 'Temporal smoothing config',
    icon: Sliders,
  },
  {
    id: 'guardrails',
    label: 'Guardrails',
    shortLabel: 'Guard',
    description: 'Data integrity checks',
    icon: Shield,
  },
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    shortLabel: 'Debug',
    description: 'Debug & troubleshoot',
    icon: Bug,
  },
  {
    id: 'stabilization',
    label: 'Stabilization',
    shortLabel: 'Stable',
    description: 'Signal stabilization',
    icon: Signal,
  },
  {
    id: 'accuracy',
    label: 'Accuracy',
    shortLabel: 'Acc',
    description: 'Accuracy dashboard',
    icon: Layers,
  },
];

interface AcuVitalSignalTilesProps {
  selectedTile?: SignalTileId | null;
  onTileSelect?: (tile: SignalTileId | null) => void;
}

export function AcuVitalSignalTiles({ selectedTile: externalTile, onTileSelect }: AcuVitalSignalTilesProps) {
  const [internalTile, setInternalTile] = useState<SignalTileId | null>(null);
  
  const selectedTile = externalTile ?? internalTile;
  const setSelectedTile = onTileSelect ?? setInternalTile;

  const handleTileClick = (tileId: SignalTileId) => {
    setSelectedTile(selectedTile === tileId ? null : tileId);
  };

  const renderPanelContent = () => {
    switch (selectedTile) {
      case 'overview':
        return <SQIMetricsCard />;
      case 'smoothing':
        return <SmoothingConfigPanel />;
      case 'guardrails':
        return <GuardrailsPanel />;
      case 'diagnostics':
        return <DiagnosticsPanel />;
      case 'stabilization':
        return <StabilizationPanel />;
      case 'accuracy':
        return <AccuracyDashboard />;
      default:
        return null;
    }
  };

  const getSelectedTileConfig = () => signalTiles.find(t => t.id === selectedTile);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-united-navy flex items-center gap-2">
        <Signal className="h-5 w-5 text-united-gold" />
        Signal Quality Controls
      </h3>

      {/* Tile Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
        {signalTiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = selectedTile === tile.id;

          return (
            <button
              key={tile.id}
              onClick={() => handleTileClick(tile.id)}
              className={cn(
                'flex flex-col items-center justify-center p-2 sm:p-3 rounded-lg border-2 transition-all duration-200',
                'min-h-[70px] sm:min-h-[80px] text-center touch-manipulation',
                isActive
                  ? 'bg-united-navy text-white border-united-gold shadow-lg'
                  : 'bg-white dark:bg-card border-united-blue-light hover:border-united-gold hover:shadow-md'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 sm:h-5 sm:w-5 mb-1',
                  isActive ? 'text-united-gold' : 'text-united-navy'
                )}
              />
              <span
                className={cn(
                  'text-xs font-semibold',
                  isActive ? 'text-white' : 'text-united-navy'
                )}
              >
                <span className="hidden sm:inline">{tile.label}</span>
                <span className="sm:hidden">{tile.shortLabel}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel Content */}
      {selectedTile && (
        <Card className="border-united-gold/30 mt-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-united-navy flex items-center gap-2">
              {getSelectedTileConfig()?.icon && (
                <span className="text-united-gold">
                  {React.createElement(getSelectedTileConfig()!.icon, { className: 'h-5 w-5' })}
                </span>
              )}
              {getSelectedTileConfig()?.label}
            </CardTitle>
            <CardDescription>
              {getSelectedTileConfig()?.description}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {renderPanelContent()}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default AcuVitalSignalTiles;
