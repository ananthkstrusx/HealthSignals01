/**
 * VitalFusion SQI Dashboard
 * Main dashboard component with all SQI sub-panels
 * Panel-based navigation (no tabs)
 */

import React, { useState } from 'react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Signal, Activity, Settings, Shield, Bug, TrendingUp, Sliders, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SQIMetricsCard } from './SQIMetricsCard';
import { FeatureExtractorPanel } from './FeatureExtractorPanel';
import { CalibrationConfigPanel } from './CalibrationConfigPanel';
import { SmoothingConfigPanel } from './SmoothingConfigPanel';
import { GuardrailsPanel } from './GuardrailsPanel';
import { DiagnosticsPanel } from './DiagnosticsPanel';
import { StabilizationPanel } from './StabilizationPanel';
import { AccuracyDashboard } from '../accuracy/AccuracyDashboard';

type PanelId = 'overview' | 'features' | 'calibration' | 'smoothing' | 'guardrails' | 'diagnostics' | 'stabilization' | 'accuracy';

interface PanelConfig {
  id: PanelId;
  label: string;
  icon: React.ElementType;
}

const panels: PanelConfig[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'features', label: 'Features', icon: TrendingUp },
  { id: 'calibration', label: 'Calibration', icon: Settings },
  { id: 'smoothing', label: 'Smoothing', icon: Sliders },
  { id: 'guardrails', label: 'Guardrails', icon: Shield },
  { id: 'diagnostics', label: 'Diagnostics', icon: Bug },
  { id: 'stabilization', label: 'Stabilization', icon: Signal },
  { id: 'accuracy', label: 'Accuracy', icon: Layers }
];

export const VFSQIDashboard: React.FC = () => {
  const [activePanel, setActivePanel] = useState<PanelId>('overview');

  const renderPanelContent = () => {
    switch (activePanel) {
      case 'overview':
        return <SQIMetricsCard />;
      case 'features':
        return <FeatureExtractorPanel />;
      case 'calibration':
        return <CalibrationConfigPanel />;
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

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Signal className="h-8 w-8 text-purple-600" />
            <div>
              <CardTitle className="text-2xl">VitalFusion Signal Quality Index</CardTitle>
              <CardDescription>
                Real-time quality assessment for SpectraSense and Facial Video pipelines
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Panel Navigator - Button-based */}
      <div className="flex flex-wrap gap-1.5 p-2 bg-muted/50 rounded-lg">
        {panels.map((panel) => {
          const Icon = panel.icon;
          const isActive = activePanel === panel.id;
          
          return (
            <Button
              key={panel.id}
              variant={isActive ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActivePanel(panel.id)}
              className={cn(
                "flex items-center gap-1.5 text-xs whitespace-nowrap",
                isActive && "bg-primary text-primary-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{panel.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Panel Content */}
      <div className="animate-fade-in">
        {renderPanelContent()}
      </div>
    </div>
  );
};
