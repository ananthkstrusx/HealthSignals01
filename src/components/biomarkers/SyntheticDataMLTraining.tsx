
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Zap, Database, FileText, TrendingUp, Shield, BookOpen, BarChart3, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import AgenticOrchestrator from '@/components/ai-biomarkers/agentic/AgenticOrchestrator';
import AgenticResultsDisplay from '@/components/ai-biomarkers/agentic/AgenticResultsDisplay';
import FDAValidationPanel from '@/components/biomarkers/FDAValidationPanel';
import IntegratedFDATrainingPanel from '@/components/biomarkers/IntegratedFDATrainingPanel';
import GCPComplianceDashboard from '@/components/gcp-compliance/GCPComplianceDashboard';
import SyntheticMLTrainingSpecPanel from '@/components/acuvital/synthetic/panels/SyntheticMLTrainingSpecPanel';
import MLTrainingImpactPanel from '@/components/biomarkers/MLTrainingImpactPanel';

type MLTrainingTileId = 
  | 'ml-impact' 
  | 'ml-spec' 
  | 'integrated-training' 
  | 'orchestrator'
  | 'gcp-compliance'
  | 'fda-validation'
  | 'results';

interface MLTrainingTileConfig {
  id: MLTrainingTileId;
  label: string;
  description: string;
  icon: LucideIcon;
}

const mlTrainingTiles: MLTrainingTileConfig[] = [
  { id: 'ml-impact', label: 'ML Impact', description: 'Training effects', icon: BarChart3 },
  { id: 'ml-spec', label: 'Training Spec', description: 'ML documentation', icon: BookOpen },
  { id: 'integrated-training', label: 'FDA Training', description: 'Integrated pipeline', icon: TrendingUp },
  { id: 'orchestrator', label: 'Agentic AI', description: 'AG2 orchestration', icon: Brain },
  { id: 'gcp-compliance', label: 'GCP', description: 'Clinical Practice', icon: Shield },
  { id: 'fda-validation', label: 'FDA Validation', description: 'Regulatory checks', icon: FileText },
  { id: 'results', label: 'Results', description: 'Analysis outputs', icon: Database },
];

const SyntheticDataMLTraining: React.FC = () => {
  const [completedWorkflowId, setCompletedWorkflowId] = useState<string | undefined>();
  const [selectedTile, setSelectedTile] = useState<MLTrainingTileId>('ml-impact');

  const handleWorkflowComplete = (workflowId: string) => {
    setCompletedWorkflowId(workflowId);
  };

  const renderContent = () => {
    switch (selectedTile) {
      case 'ml-impact':
        return <MLTrainingImpactPanel />;
      case 'ml-spec':
        return <SyntheticMLTrainingSpecPanel />;
      case 'integrated-training':
        return <IntegratedFDATrainingPanel />;
      case 'orchestrator':
        return <AgenticOrchestrator onWorkflowComplete={handleWorkflowComplete} />;
      case 'gcp-compliance':
        return <GCPComplianceDashboard />;
      case 'fda-validation':
        return <FDAValidationPanel />;
      case 'results':
        return <AgenticResultsDisplay workflowId={completedWorkflowId} />;
      default:
        return <MLTrainingImpactPanel />;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Brain className="h-6 w-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-900">Real-Time AI Biomarker Analysis Platform</h3>
              <p className="text-sm text-purple-700">
                60-second spectral scanning with enhanced proprietary formulae and ML Training for Indian population
              </p>
            </div>
            <div className="ml-auto flex gap-2">
              <Badge variant="outline" className="text-purple-700 border-purple-300">
                <Zap className="w-3 h-3 mr-1" />
                PyTorch Enhanced
              </Badge>
              <Badge variant="outline" className="text-blue-700 border-blue-300">
                <Database className="w-3 h-3 mr-1" />
                AG2 Agents
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mobile-optimized tile navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {mlTrainingTiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = selectedTile === tile.id;
          
          return (
            <button
              key={tile.id}
              onClick={() => setSelectedTile(tile.id)}
              className={cn(
                'flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all',
                'min-h-[80px] text-center touch-manipulation',
                'focus:outline-none focus:ring-2 focus:ring-united-gold/50',
                isActive
                  ? 'bg-united-navy text-white border-united-gold shadow-lg'
                  : 'bg-white dark:bg-card border-border hover:border-united-gold hover:shadow-md'
              )}
            >
              <Icon className={cn('h-5 w-5 mb-1', isActive ? 'text-united-gold' : 'text-united-navy dark:text-white')} />
              <span className={cn('text-sm font-semibold', isActive ? 'text-white' : 'text-united-navy dark:text-white')}>
                {tile.label}
              </span>
              <span className={cn('text-xs mt-0.5 hidden sm:block', isActive ? 'text-white/80' : 'text-muted-foreground')}>
                {tile.description}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel content */}
      <div className="mt-4">
        {renderContent()}
      </div>
    </div>
  );
};

export default SyntheticDataMLTraining;
