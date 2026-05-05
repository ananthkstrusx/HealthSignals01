import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Brain, AlertTriangle, ChevronDown, ChevronUp, ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { NeuroCognitiveEngine } from '@/services/nce';
import type { NCEInput, NCEInsight, RiskLevel, BandedValue } from '@/services/nce/nceTypes';

const RISK_COLORS: Record<RiskLevel, string> = {
  low: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400',
  high: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/30 dark:text-orange-400',
  critical: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400',
};

const RISK_GAUGE_COLORS: Record<RiskLevel, string> = {
  low: 'text-green-500',
  medium: 'text-yellow-500',
  high: 'text-orange-500',
  critical: 'text-red-500',
};

interface NCESummaryWidgetProps {
  input: NCEInput;
  showLink?: boolean;
  compact?: boolean;
  filterCategory?: string;
}

function BandedBar({ label, bv }: { label: string; bv: BandedValue }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground truncate">{label}</span>
        <span className="font-medium">{(bv.value * 100).toFixed(0)}%</span>
      </div>
      <div className="relative h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        {/* Band range */}
        <div
          className="absolute h-full bg-united-gold/20 rounded-full"
          style={{ left: `${bv.low * 100}%`, width: `${(bv.high - bv.low) * 100}%` }}
        />
        {/* Value */}
        <div
          className="absolute h-full bg-united-gold rounded-full"
          style={{ width: `${bv.value * 100}%` }}
        />
      </div>
    </div>
  );
}

export function NCESummaryWidget({ input, showLink = true, compact = false, filterCategory }: NCESummaryWidgetProps) {
  const [contradictionsOpen, setContradictionsOpen] = useState(false);

  const insight: NCEInsight = useMemo(() => {
    const engine = new NeuroCognitiveEngine();
    return engine.analyze(input);
  }, [input]);

  const filteredRecs = filterCategory
    ? insight.recommendations.filter(r => r.category === filterCategory)
    : insight.recommendations;
  const topRecs = filteredRecs.slice(0, 3);

  return (
    <Card className="border-united-gold/30 shadow-sm">
      <CardHeader className={cn('pb-3', compact && 'p-3 sm:p-4 pb-2')}>
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-united-gold" />
            <span className="text-united-navy dark:text-white">NeuroCognitive Engine</span>
          </span>
          <Badge variant="outline" className={cn('text-xs', RISK_COLORS[insight.unifiedRiskLevel])}>
            {insight.unifiedRiskLevel.toUpperCase()} RISK
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className={cn('space-y-4', compact && 'px-3 sm:px-4 pb-3 sm:pb-4 pt-0 space-y-3')}>
        {/* Risk Score Gauge */}
        <div className="flex items-center gap-4">
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Unified Neuro Risk</span>
              <span className={cn('font-bold', RISK_GAUGE_COLORS[insight.unifiedRiskLevel])}>
                {(insight.unifiedRiskScore * 100).toFixed(0)}%
              </span>
            </div>
            <Progress value={insight.unifiedRiskScore * 100} className="h-2" />
          </div>
        </div>

        {/* Cognitive State Mini-Bars */}
        <div className="grid grid-cols-1 gap-2">
          <BandedBar label="Cognitive Load" bv={insight.cognitiveState.cognitive_load} />
          <BandedBar label="Fatigue" bv={insight.cognitiveState.fatigue} />
          <BandedBar label="Attention" bv={insight.cognitiveState.attention} />
        </div>

        {/* Trust / Confidence */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Trust & Confidence
            </span>
            <span className="font-medium">{(insight.trustLayer.confidence.value * 100).toFixed(0)}%</span>
          </div>
          <Progress value={insight.trustLayer.confidence.value * 100} className="h-1.5" />
        </div>

        {/* Contradictions */}
        {insight.contradictions.length > 0 && (
          <Collapsible open={contradictionsOpen} onOpenChange={setContradictionsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between px-2 min-h-[44px] text-sm touch-manipulation">
                <span className="flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {insight.contradictions.length} Contradiction{insight.contradictions.length > 1 ? 's' : ''}
                </span>
                {contradictionsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-1">
              {insight.contradictions.map(c => (
                <div key={c.id} className="text-xs p-2 rounded bg-muted/50 border">
                  <span className="font-medium">{c.moduleA} ↔ {c.moduleB}:</span>{' '}
                  <span className="text-muted-foreground">{c.description}</span>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Top Recommendations */}
        {topRecs.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Top Recommendations
            </h4>
            {topRecs.map(rec => (
              <div key={rec.id} className="flex items-start gap-2 text-xs">
                <Activity className="h-3.5 w-3.5 mt-0.5 text-united-gold shrink-0" />
                <span>{rec.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* Link to full page */}
        {showLink && (
          <Link to="/vital-signals/neurocognitive">
            <Button variant="outline" size="sm" className="w-full min-h-[44px] border-united-gold/50 text-united-navy hover:bg-united-gold/10 touch-manipulation">
              View Full Analysis
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
