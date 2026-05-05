/**
 * AcuVital One - Physiological Intelligence Panel
 * 
 * Displays all 9 intelligence layers in a comprehensive panel
 * Following the Master Prompt Pack specifications
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Brain, 
  Activity, 
  Heart, 
  Clock, 
  AlertTriangle, 
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  Moon,
  Pill,
  Zap,
  BarChart3,
} from 'lucide-react';
import type { PhysiologicalIntelligenceResult } from '@/types/physiologicalIntelligenceTypes';

interface PhysiologicalIntelligencePanelProps {
  intelligence: PhysiologicalIntelligenceResult | null;
  showDetailedView?: boolean;
}

export function PhysiologicalIntelligencePanel({ 
  intelligence,
  showDetailedView = false,
}: PhysiologicalIntelligencePanelProps) {
  if (!intelligence) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-foreground flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Physiological Intelligence
          </CardTitle>
          <CardDescription>Awaiting scan data for analysis</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { 
    physiologicalConfidence,
    bpBand,
    adaptationWindow,
    pulsePressure,
    baroreflexPlausibility,
    nighttimeAnalysis,
    instabilityDetection,
    changeExplanation,
    vascularAge,
    summary,
  } = intelligence;

  const confidenceColor = 
    physiologicalConfidence.level === 'High' ? 'text-green-600' :
    physiologicalConfidence.level === 'Medium' ? 'text-amber-600' : 'text-red-600';

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-foreground flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              {summary.headline}
            </CardTitle>
            <Badge 
              variant="outline" 
              className={`${confidenceColor} border-current`}
            >
              {physiologicalConfidence.level} Confidence
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Key Insights */}
          {summary.keyInsights.length > 0 && (
            <div className="space-y-1">
              {summary.keyInsights.map((insight, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Info className="h-4 w-4 mt-0.5 text-primary" />
                  <span>{insight}</span>
                </div>
              ))}
            </div>
          )}

          {/* Warnings */}
          {summary.warnings.length > 0 && (
            <Alert variant="destructive" className="border-amber-500/50 bg-amber-500/10">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle className="text-amber-700">Attention</AlertTitle>
              <AlertDescription className="text-amber-600">
                {summary.warnings.join(' ')}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* BP Band Display - 2️⃣ */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Activity className="h-4 w-4 text-red-500" />
            Blood Pressure Range
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <BPBandDisplay 
              label="Systolic"
              band={bpBand.systolic}
              color="text-red-600"
            />
            <BPBandDisplay 
              label="Diastolic"
              band={bpBand.diastolic}
              color="text-blue-600"
            />
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {bpBand.stateContext} • {bpBand.variabilityContext} variability
          </div>
        </CardContent>
      </Card>

      {/* Physiological Confidence - 1️⃣ */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-purple-500" />
            Physiological Confidence
            {physiologicalConfidence.confidenceVsSqiDelta < -0.1 && (
              <Badge variant="outline" className="text-amber-600 ml-2 text-xs">
                Lower than signal quality
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(physiologicalConfidence.factors).map(([key, value]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <span className={value >= 0.7 ? 'text-green-600' : value >= 0.5 ? 'text-amber-600' : 'text-red-600'}>
                    {Math.round(value * 100)}%
                  </span>
                </div>
                <Progress value={value * 100} className="h-1" />
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground">
            {physiologicalConfidence.rationale.map((r, i) => (
              <div key={i}>• {r}</div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Adaptation Window - 3️⃣ */}
      {adaptationWindow.isActive && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              {adaptationWindow.type === 'MEDICATION' ? (
                <Pill className="h-4 w-4 text-amber-600" />
              ) : (
                <Zap className="h-4 w-4 text-amber-600" />
              )}
              Adaptation Window Active
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{adaptationWindow.reasoning}</p>
            <div className="mt-2 flex gap-2 text-xs">
              <Badge variant="outline" className="text-amber-600">
                Anchor weight reduced
              </Badge>
              <Badge variant="outline" className="text-amber-600">
                Alerts delayed {adaptationWindow.alertDelayScans} scans
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pulse Pressure - 4️⃣ */}
      {pulsePressure.isRelevantToSurface && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Heart className="h-4 w-4 text-pink-500" />
              Pulse Pressure Insight
              <TrendIcon trend={pulsePressure.trend} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pulsePressure.current} mmHg</div>
            <p className="text-sm text-muted-foreground mt-1">
              {pulsePressure.interpretation}
            </p>
            <Badge variant="outline" className="mt-2">
              {pulsePressure.mechanism.replace('_', ' ')} mechanism
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Nighttime Analysis - 6️⃣ */}
      {nighttimeAnalysis.isNighttime && (
        <Card className="border-indigo-500/30 bg-indigo-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Moon className="h-4 w-4 text-indigo-500" />
              Nighttime Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{nighttimeAnalysis.reasoning}</p>
            {nighttimeAnalysis.nonDipperFlag && (
              <Alert className="mt-2 border-amber-500/50 bg-amber-500/10">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-600 text-xs">
                  Non-dipping pattern detected
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Early Instability Detection - 7️⃣ */}
      {instabilityDetection.isDetected && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Early Pattern Detection
              <Badge variant="outline" className="text-amber-600">
                {instabilityDetection.severity}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{instabilityDetection.message}</p>
            <div className="mt-2 text-xs text-muted-foreground">
              BP variance: {instabilityDetection.bpVarianceMetric.toFixed(1)} mmHg
              {instabilityDetection.hrStabilityPreserved && ' • HR stable'}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Change Explanation - 8️⃣ */}
      {changeExplanation && changeExplanation.isSignificant && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500" />
              Why Did This Change?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{changeExplanation.explanation}</p>
            <Separator className="my-2" />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="font-medium text-green-600">Stable:</div>
                {changeExplanation.stableFactors.map((f, i) => (
                  <div key={i} className="text-muted-foreground">• {f}</div>
                ))}
              </div>
              <div>
                <div className="font-medium text-amber-600">Changed:</div>
                {changeExplanation.changingFactors.map((f, i) => (
                  <div key={i} className="text-muted-foreground">• {f}</div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Vascular Age - 9️⃣ */}
      {showDetailedView && vascularAge && vascularAge.isSufficientData && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-500" />
              Vascular Age Insight
              <Badge variant="outline" className="text-xs">
                Trend-Based
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">{vascularAge.estimatedVascularAge}</span>
              <span className="text-muted-foreground">years</span>
              <VascularAgeBadge 
                direction={vascularAge.direction} 
                difference={vascularAge.difference} 
              />
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {vascularAge.interpretation}
            </p>
            <p className="text-xs text-muted-foreground mt-2 italic">
              {vascularAge.disclaimer}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Baroreflex Plausibility - 5️⃣ (detailed view only) */}
      {showDetailedView && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-500" />
              Baroreflex Plausibility
              <Badge 
                variant="outline" 
                className={
                  baroreflexPlausibility.level === 'high' ? 'text-green-600' :
                  baroreflexPlausibility.level === 'moderate' ? 'text-amber-600' : 'text-red-600'
                }
              >
                {baroreflexPlausibility.level}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{baroreflexPlausibility.reasoning}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div>BP change: {baroreflexPlausibility.bpChange > 0 ? '+' : ''}{baroreflexPlausibility.bpChange} mmHg</div>
              <div>HR change: {baroreflexPlausibility.hrChange > 0 ? '+' : ''}{baroreflexPlausibility.hrChange} bpm</div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Sub-components

function BPBandDisplay({ 
  label, 
  band, 
  color 
}: { 
  label: string; 
  band: { pointEstimate: number; bandMin: number; bandMax: number; bandWidth: number }; 
  color: string;
}) {
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-bold ${color}`}>{band.pointEstimate}</span>
        <span className="text-xs text-muted-foreground">mmHg</span>
      </div>
      <div className="text-xs text-muted-foreground">
        Range: {band.bandMin}-{band.bandMax}
      </div>
      {/* Visual band indicator */}
      <div className="relative h-2 bg-muted rounded-full">
        <div 
          className={`absolute h-full rounded-full ${color.replace('text-', 'bg-')}/30`}
          style={{ width: '100%' }}
        />
        <div 
          className={`absolute h-full w-1 rounded-full ${color.replace('text-', 'bg-')}`}
          style={{ left: '50%', transform: 'translateX(-50%)' }}
        />
      </div>
    </div>
  );
}

function TrendIcon({ trend }: { trend: 'widening' | 'stable' | 'narrowing' }) {
  if (trend === 'widening') {
    return <TrendingUp className="h-4 w-4 text-amber-500" />;
  }
  if (trend === 'narrowing') {
    return <TrendingDown className="h-4 w-4 text-blue-500" />;
  }
  return <Minus className="h-4 w-4 text-muted-foreground" />;
}

function VascularAgeBadge({ 
  direction, 
  difference 
}: { 
  direction: 'younger' | 'same' | 'older'; 
  difference: number; 
}) {
  if (direction === 'same') {
    return <Badge variant="outline" className="text-green-600">Age-appropriate</Badge>;
  }
  if (direction === 'younger') {
    return <Badge variant="outline" className="text-green-600">{Math.abs(difference)}y younger</Badge>;
  }
  return <Badge variant="outline" className="text-amber-600">{Math.abs(difference)}y older</Badge>;
}

export default PhysiologicalIntelligencePanel;
