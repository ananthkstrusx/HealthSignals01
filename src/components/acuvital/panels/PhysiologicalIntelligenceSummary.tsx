/**
 * AcuVital One - Physiological Intelligence Summary Card
 * 
 * Compact summary view for embedding in other panels
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { 
  Brain, 
  AlertTriangle, 
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronRight,
} from 'lucide-react';
import type { PhysiologicalIntelligenceResult } from '@/types/physiologicalIntelligenceTypes';

interface PhysiologicalIntelligenceSummaryProps {
  intelligence: PhysiologicalIntelligenceResult | null;
  onViewDetails?: () => void;
  compact?: boolean;
}

export function PhysiologicalIntelligenceSummary({ 
  intelligence,
  onViewDetails,
  compact = false,
}: PhysiologicalIntelligenceSummaryProps) {
  if (!intelligence) {
    return null;
  }

  const { 
    physiologicalConfidence,
    bpBand,
    instabilityDetection,
    adaptationWindow,
    summary,
  } = intelligence;

  const confidenceColor = 
    physiologicalConfidence.level === 'High' ? 'bg-green-500/10 text-green-600 border-green-500/30' :
    physiologicalConfidence.level === 'Medium' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' : 
    'bg-red-500/10 text-red-600 border-red-500/30';

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <Brain className="h-3 w-3 text-primary" />
        <Badge variant="outline" className={confidenceColor}>
          {physiologicalConfidence.level}
        </Badge>
        {instabilityDetection.isDetected && (
          <AlertTriangle className="h-3 w-3 text-amber-500" />
        )}
        {adaptationWindow.isActive && (
          <Badge variant="outline" className="text-amber-600">
            Adapting
          </Badge>
        )}
      </div>
    );
  }

  return (
    <div 
      className="p-3 rounded-lg border border-border/50 bg-muted/30 space-y-2 cursor-pointer hover:bg-muted/50 transition-colors"
      onClick={onViewDetails}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">{summary.headline}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={confidenceColor}>
            {physiologicalConfidence.level}
          </Badge>
          {onViewDetails && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
        </div>
      </div>

      {/* BP Band Summary */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1">
          <Activity className="h-3 w-3 text-red-500" />
          <span className="text-muted-foreground">SBP:</span>
          <span className="font-medium">{bpBand.systolic.bandMin}-{bpBand.systolic.bandMax}</span>
          <span className="text-xs text-muted-foreground">mmHg</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-muted-foreground">DBP:</span>
          <span className="font-medium">{bpBand.diastolic.bandMin}-{bpBand.diastolic.bandMax}</span>
          <span className="text-xs text-muted-foreground">mmHg</span>
        </div>
      </div>

      {/* Warnings */}
      {summary.warnings.length > 0 && (
        <div className="flex items-center gap-1 text-xs text-amber-600">
          <AlertTriangle className="h-3 w-3" />
          {summary.warnings[0]}
        </div>
      )}

      {/* Adaptation indicator */}
      {adaptationWindow.isActive && (
        <div className="text-xs text-amber-600">
          {adaptationWindow.type} adaptation active
        </div>
      )}
    </div>
  );
}

/**
 * Compact BP Band indicator for inline display
 */
export function BPBandIndicator({ 
  sbp, 
  dbp,
  sbpRange,
  dbpRange,
  variability,
}: { 
  sbp: number;
  dbp: number;
  sbpRange: { min: number; max: number };
  dbpRange: { min: number; max: number };
  variability: 'low' | 'moderate' | 'high';
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold text-red-600">{sbp}</span>
        <span className="text-muted-foreground">/</span>
        <span className="text-lg font-bold text-blue-600">{dbp}</span>
      </div>
      <div className="text-xs text-muted-foreground">
        ({sbpRange.min}-{sbpRange.max}/{dbpRange.min}-{dbpRange.max})
      </div>
      {variability !== 'low' && (
        <Badge 
          variant="outline" 
          className={variability === 'high' ? 'text-amber-600' : 'text-muted-foreground'}
        >
          {variability === 'high' ? <TrendingUp className="h-3 w-3 mr-1" /> : null}
          {variability}
        </Badge>
      )}
    </div>
  );
}

/**
 * Change explanation tooltip content
 */
export function ChangeExplanationTooltip({
  explanation,
}: {
  explanation: NonNullable<PhysiologicalIntelligenceResult['changeExplanation']>;
}) {
  return (
    <div className="space-y-2 max-w-xs">
      <p className="text-sm">{explanation.explanation}</p>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="font-medium text-green-600">Stable:</div>
          {explanation.stableFactors.map((f, i) => (
            <div key={i} className="text-muted-foreground">• {f}</div>
          ))}
        </div>
        <div>
          <div className="font-medium text-amber-600">Changed:</div>
          {explanation.changingFactors.map((f, i) => (
            <div key={i} className="text-muted-foreground">• {f}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default PhysiologicalIntelligenceSummary;
