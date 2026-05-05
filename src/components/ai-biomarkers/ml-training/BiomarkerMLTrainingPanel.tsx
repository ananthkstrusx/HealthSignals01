import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, BarChart3, Settings, Play, Zap, Users, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TrainingAnalysisTab } from '@/components/ai-ecg/ml-training/TrainingAnalysisTab';
import { ModelsTab } from '@/components/ai-ecg/ml-training/ModelsTab';
import { MonitoringTab } from '@/components/ai-ecg/ml-training/MonitoringTab';
import { EvaluationTab } from '@/components/ai-ecg/ml-training/EvaluationTab';
import { BiomarkerMLOrchestrator } from './BiomarkerMLOrchestrator';
import { AutoIterativeTrainingPanel } from './AutoIterativeTrainingPanel';
import { AdvancedMLFineTuner } from '@/components/ai-biomarkers/ml-optimization/AdvancedMLFineTuner';
import { AITrainingMonitor } from '@/components/ai-training/AITrainingMonitor';
import { TrainingMetricsChart } from '@/components/ai-training/TrainingMetricsChart';
import { ContinuousLearningIndicator } from '@/components/ai-training/ContinuousLearningIndicator';
import { PerParameterMetricsView } from '@/components/ai-training/PerParameterMetricsView';
import { ClinicalAccuracyGuardian } from './clinical-accuracy/ClinicalAccuracyGuardian';
import { useAuth } from '@/contexts/auth/AuthProvider';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

type MLPanel = 'auto-iterative' | 'orchestrator' | 'optimization' | 'analysis' | 'performance' | 'monitor' | 'evaluate' | 'clinical-accuracy';

interface PanelConfig {
  id: MLPanel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PanelGroup {
  title: string;
  panels: PanelConfig[];
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Training',
    panels: [
      { id: 'auto-iterative', label: 'Auto-Train', icon: Zap },
      { id: 'orchestrator', label: 'Population', icon: Users },
    ]
  },
  {
    title: 'Optimization',
    panels: [
      { id: 'optimization', label: 'Optimize', icon: Settings },
      { id: 'analysis', label: 'Analysis', icon: Play },
    ]
  },
  {
    title: 'Metrics',
    panels: [
      { id: 'performance', label: 'Performance', icon: BarChart3 },
      { id: 'monitor', label: 'Monitor', icon: Zap },
    ]
  },
  {
    title: 'Validation',
    panels: [
      { id: 'evaluate', label: 'Evaluate', icon: Settings },
      { id: 'clinical-accuracy', label: 'Clinical Accuracy', icon: Shield },
    ]
  },
];

export function BiomarkerMLTrainingPanel() {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const [activePanel, setActivePanel] = useState<MLPanel>('orchestrator');

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap",
          isActive && "bg-primary text-primary-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span className="hidden sm:inline">{panel.label}</span>
        <span className="sm:hidden">{panel.label.split(' ')[0]}</span>
      </Button>
    );
  };

  const renderPanelGroup = (group: PanelGroup, index: number) => (
    <div 
      key={group.title} 
      className={cn(
        "space-y-2",
        index > 0 && "pt-3 border-t border-border"
      )}
    >
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {group.title}
      </div>
      <div className="flex flex-wrap gap-2">
        {group.panels.map(renderButton)}
      </div>
    </div>
  );

  const renderPanel = () => {
    switch (activePanel) {
      case 'auto-iterative':
        return <AutoIterativeTrainingPanel />;
      case 'orchestrator':
        return <BiomarkerMLOrchestrator />;
      case 'optimization':
        return <AdvancedMLFineTuner />;
      case 'analysis':
        return <TrainingAnalysisTab />;
      case 'performance':
        return (
          <div className="space-y-6">
            <ContinuousLearningIndicator />
            <TrainingMetricsChart />
            <PerParameterMetricsView />
          </div>
        );
      case 'monitor':
        return (
          <div className="space-y-6">
            {hasRole('super_user') && <AITrainingMonitor />}
            <MonitoringTab />
          </div>
        );
      case 'evaluate':
        return <EvaluationTab />;
      case 'clinical-accuracy':
        return <ClinicalAccuracyGuardian />;
      default:
        return <BiomarkerMLOrchestrator />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-6 w-6" />
          Biomarker ML Training & Model Management
          <Badge variant="outline">PyTorch v4.1</Badge>
          <Badge variant="default">95% Accuracy Target</Badge>
        </CardTitle>
        <CardDescription>
          Enhanced ML training optimized for global population biomarker estimation across all vitals with focus on HT, Diabetes, and Low Hb conditions
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Panel Navigation */}
        <div className="space-y-3 mb-6">
          {panelGroups.map((group, index) => renderPanelGroup(group, index))}
        </div>

        {/* Active Panel Content */}
        <div className="mt-6">
          {renderPanel()}
        </div>
      </CardContent>
    </Card>
  );
}
