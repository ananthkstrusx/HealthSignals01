/**
 * AcuVital Super User Tiles
 * 
 * Advanced configuration panels as interactive tiles
 * Includes Calibration Sync tile for anchor management
 * Includes Twinsphere Digital Twin integration
 */

import React, { useState } from 'react';
import { 
  Workflow, Sliders, Brain, Signal, Shield, Sun, 
  Cloud, Beaker, LucideIcon, Settings2, Sparkles, Target, RefreshCw,
  GraduationCap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { VFSQIDashboard } from '@/components/acuvital/sqi/VFSQIDashboard';
import { AcuVitalAIPanel } from './panels/AcuVitalAIPanel';
import { CalibrationSyncPanel } from './panels/CalibrationSyncPanel';
import { TwinsphereIntegrationPanel } from './panels/TwinsphereIntegrationPanel';
import { AcuVitalTwinsphereAIPanel } from './AcuVitalTwinsphereAIPanel';
import { SyntheticPipelineLayout } from './synthetic/SyntheticPipelineLayout';
import SyntheticDataMLTraining from '@/components/biomarkers/SyntheticDataMLTraining';

export type SuperUserTileId = 
  | 'vfsqi' 
  | 'cloud-sync'
  | 'synthetic'
  | 'ml-training'
  | 'ai-interpretation'
  | 'anchor-sync'
  | 'twinsphere'
  | 'twinsphere-ai';

interface SubTileConfig {
  id: SuperUserTileId;
  label: string;
  description: string;
  icon: LucideIcon;
  highlight?: boolean;
}

const subTiles: SubTileConfig[] = [
  {
    id: 'twinsphere',
    label: 'Digital Twin',
    description: 'Twinsphere integration',
    icon: Brain,
    highlight: true,
  },
  {
    id: 'anchor-sync',
    label: 'Calibration Sync',
    description: 'Unified anchor management',
    icon: Target,
  },
  {
    id: 'vfsqi',
    label: 'VF-SQI',
    description: 'Signal Quality Index',
    icon: Signal,
  },
  {
    id: 'cloud-sync',
    label: 'Cloud Sync',
    description: 'Data synchronization',
    icon: Cloud,
  },
  {
    id: 'synthetic',
    label: 'Synthetic',
    description: 'Synthetic data generation',
    icon: Beaker,
  },
  {
    id: 'ml-training',
    label: 'ML Training',
    description: 'Training spec & validation',
    icon: GraduationCap,
    highlight: true,
  },
  {
    id: 'ai-interpretation',
    label: 'AI Interpretation',
    description: 'Open-source LLM controls',
    icon: Sparkles,
  },
  {
    id: 'twinsphere-ai',
    label: 'Twin AI',
    description: 'Digital Twin AI insights',
    icon: Sparkles,
  },
];

export function AcuVitalSuperUserTiles() {
  const [selectedTile, setSelectedTile] = useState<SuperUserTileId | null>(null);

  const handleTileClick = (tileId: SuperUserTileId) => {
    setSelectedTile(selectedTile === tileId ? null : tileId);
  };

  const renderPanelContent = () => {
    switch (selectedTile) {
      case 'twinsphere':
        return <TwinsphereIntegrationPanel />;
      case 'twinsphere-ai':
        return <AcuVitalTwinsphereAIPanel role="physician" />;
      case 'anchor-sync':
        return <CalibrationSyncPanel />;
      case 'vfsqi':
        return <VFSQIDashboard />;
      case 'cloud-sync':
        return (
          <div className="p-4 text-center text-muted-foreground">
            <Cloud className="h-12 w-12 mx-auto mb-2 text-primary" />
            <p>Cloud Synchronization</p>
            <p className="text-sm mt-2">Manage data sync between local and cloud storage</p>
          </div>
        );
      case 'synthetic':
        return <SyntheticPipelineLayout />;
      case 'ml-training':
        return <SyntheticDataMLTraining />;
      case 'ai-interpretation':
        return <AcuVitalAIPanel />;
      default:
        return null;
    }
  };

  const getSelectedTileConfig = () => subTiles.find(t => t.id === selectedTile);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" />
        Super User Controls
      </h3>

      {/* Tile Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {subTiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = selectedTile === tile.id;

          return (
            <button
              key={tile.id}
              onClick={() => handleTileClick(tile.id)}
              className={cn(
                'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200',
                'min-h-[90px] text-center touch-manipulation',
                isActive
                  ? 'bg-primary text-primary-foreground border-primary shadow-lg'
                  : tile.highlight
                    ? 'bg-accent/30 border-accent hover:border-primary hover:shadow-md'
                    : 'bg-card border-border hover:border-primary hover:shadow-md'
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 mb-2',
                  isActive ? 'text-primary-foreground' : 'text-foreground'
                )}
              />
              <span
                className={cn(
                  'text-sm font-semibold',
                  isActive ? 'text-primary-foreground' : 'text-foreground'
                )}
              >
                {tile.label}
              </span>
              <span
                className={cn(
                  'text-xs mt-1 hidden sm:block',
                  isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
                )}
              >
                {tile.description}
              </span>
              {tile.highlight && !isActive && (
                <Badge className="mt-1 text-[9px]">NEW</Badge>
              )}
            </button>
          );
        })}
      </div>

      {/* Panel Content */}
      {selectedTile && (
        <Card className="border-primary/30 mt-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-foreground flex items-center gap-2">
              {getSelectedTileConfig()?.icon && (
                <span className="text-primary">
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

export default AcuVitalSuperUserTiles;
