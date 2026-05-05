/**
 * Synthetic Impact Analyzer
 * Main tile-based dashboard for regulatory-grade ML training impact assessment
 */

import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { 
  FileCheck, Settings, Layers, Activity, Shield, Scale, 
  TrendingUp, CheckCircle, AlertTriangle, RefreshCw, Database,
  GitCompare,
  LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSyntheticImpactAnalysis } from '@/hooks/impact-analyzer/useSyntheticImpactAnalysis';
import { AnalysisTileId } from '@/types/syntheticImpactAnalyzer';

// Tile components
import ExecutiveSummaryTile from './tiles/ExecutiveSummaryTile';
import ParameterStabilityTile from './tiles/ParameterStabilityTile';
import RepresentationConsistencyTile from './tiles/RepresentationConsistencyTile';
import InferenceOutputTile from './tiles/InferenceOutputTile';
import ConfidenceUncertaintyTile from './tiles/ConfidenceUncertaintyTile';
import FairnessReverificationTile from './tiles/FairnessReverificationTile';
import SyntheticSensitivityTile from './tiles/SyntheticSensitivityTile';
import AblationProofTile from './tiles/AblationProofTile';
import BlandAltmanAgreementTile from './tiles/BlandAltmanAgreementTile';

interface AnalyzerTileConfig {
  id: AnalysisTileId;
  label: string;
  description: string;
  icon: LucideIcon;
}

const analyzerTiles: AnalyzerTileConfig[] = [
  { id: 'executive-summary', label: 'Summary', description: 'GO/NO-GO', icon: FileCheck },
  { id: 'parameter-stability', label: 'Parameters', description: 'Drift analysis', icon: Settings },
  { id: 'representation-consistency', label: 'Latent', description: 'Representations', icon: Layers },
  { id: 'inference-output', label: 'Inference', description: 'Output impact', icon: Activity },
  { id: 'confidence-uncertainty', label: 'Confidence', description: 'SQI checks', icon: Shield },
  { id: 'fairness-reverification', label: 'Fairness', description: 'Subgroups', icon: Scale },
  { id: 'synthetic-sensitivity', label: 'Sensitivity', description: 'Ratio effects', icon: TrendingUp },
  { id: 'ablation-proof', label: 'Ablation', description: 'M1 vs M0', icon: CheckCircle },
  { id: 'bland-altman-agreement', label: 'Agreement', description: 'B-A Plots', icon: GitCompare },
];

export const SyntheticImpactAnalyzer: React.FC = () => {
  const { analysis, loading, error, refetch } = useSyntheticImpactAnalysis();
  const [selectedTile, setSelectedTile] = useState<AnalysisTileId>('executive-summary');

  if (loading) {
    return (
      <div className="space-y-4">
        <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <FileCheck className="h-6 w-6 text-indigo-600" />
              <div>
                <h3 className="font-semibold text-indigo-900">Synthetic Training Impact Analyzer</h3>
                <p className="text-sm text-indigo-700">Loading analysis data from pipeline...</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <Skeleton key={i} className="h-[80px] rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900">Error Loading Analysis</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <Button variant="outline" size="sm" onClick={refetch}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return (
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-amber-600" />
            <div>
              <h3 className="font-semibold text-amber-900">No Analysis Available</h3>
              <p className="text-sm text-amber-700">
                Run the Synthetic Pipeline first to generate training data for impact analysis.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderContent = () => {
    switch (selectedTile) {
      case 'executive-summary':
        return <ExecutiveSummaryTile summary={analysis.executiveSummary} />;
      case 'parameter-stability':
        return <ParameterStabilityTile data={analysis.parameterStability} />;
      case 'representation-consistency':
        return <RepresentationConsistencyTile data={analysis.representationConsistency} />;
      case 'inference-output':
        return <InferenceOutputTile data={analysis.inferenceOutput} />;
      case 'confidence-uncertainty':
        return <ConfidenceUncertaintyTile data={analysis.confidenceUncertainty} />;
      case 'fairness-reverification':
        return <FairnessReverificationTile data={analysis.fairnessReverification} />;
      case 'synthetic-sensitivity':
        return <SyntheticSensitivityTile data={analysis.syntheticSensitivity} />;
      case 'ablation-proof':
        return <AblationProofTile data={analysis.ablationProof} />;
      case 'bland-altman-agreement':
        return <BlandAltmanAgreementTile data={analysis.blandAltmanAgreement} />;
      default:
        return <ExecutiveSummaryTile summary={analysis.executiveSummary} />;
    }
  };

  const verdictConfig = {
    'GO': { className: 'bg-green-100 text-green-700 border-green-300', label: 'GO' },
    'CONDITIONAL': { className: 'bg-amber-100 text-amber-700 border-amber-300', label: 'REVIEW' },
    'NO-GO': { className: 'bg-red-100 text-red-700 border-red-300', label: 'BLOCKED' },
  };

  return (
    <div className="space-y-4">
      {/* Header with verdict badge */}
      <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <FileCheck className="h-6 w-6 text-indigo-600" />
            <div className="flex-1">
              <h3 className="font-semibold text-indigo-900">Synthetic Training Impact Analyzer</h3>
              <p className="text-sm text-indigo-700">
                Regulatory-grade validation of synthetic data training effects
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge 
                variant="outline" 
                className={cn('text-sm font-bold', verdictConfig[analysis.executiveSummary.verdict].className)}
              >
                {verdictConfig[analysis.executiveSummary.verdict].label}
              </Badge>
              <Badge variant="outline" className="text-indigo-700 border-indigo-300">
                v{analysis.coefficientVersion}
              </Badge>
              <Button variant="ghost" size="sm" onClick={refetch}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mobile-optimized tile navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {analyzerTiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = selectedTile === tile.id;
          
          return (
            <button
              key={tile.id}
              onClick={() => setSelectedTile(tile.id)}
              className={cn(
                'flex flex-col items-center justify-center p-2.5 rounded-lg border-2 transition-all',
                'min-h-[72px] text-center touch-manipulation',
                'focus:outline-none focus:ring-2 focus:ring-indigo-400/50',
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                  : 'bg-white dark:bg-card border-border hover:border-indigo-400 hover:bg-muted/50'
              )}
            >
              <Icon className={cn('h-5 w-5 mb-1', isActive ? 'text-white' : 'text-indigo-600')} />
              <span className={cn('text-xs font-semibold', isActive ? 'text-white' : 'text-foreground')}>
                {tile.label}
              </span>
              <span className={cn('text-[10px] hidden sm:block', isActive ? 'text-white/80' : 'text-muted-foreground')}>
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

export default SyntheticImpactAnalyzer;
