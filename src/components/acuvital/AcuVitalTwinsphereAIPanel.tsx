/**
 * AcuVital One - Twinsphere AI Interpretation Panel
 * 
 * Implements Prompt 6: AI Interpretation Tile – Twinsphere Integration
 * 
 * Features:
 * - Role-specific interpretations (patient vs physician)
 * - Combines real measurements with twin-modeled trends
 * - Calibration-aware confidence display
 * - Safety labels on all outputs
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Brain,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Info,
  Sparkles,
  Activity,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTwinsphereInsights, useLongitudinalState } from '@/hooks/acuvital/useTwinsphereIntegration';
import { useAuth } from '@/contexts/AuthContext';
import type { TwinsphereInsight } from '@/services/acuvital/twinsphereIntegration';

// =====================================================
// TYPES
// =====================================================

interface ObservedVsModeledData {
  parameter: string;
  observed: number | null;
  modeled: number | null;
  divergence: number | null; // percentage
  trendDirection: 'up' | 'down' | 'stable';
}

interface InterpretationSection {
  title: string;
  content: string;
  confidence: number;
  calibrationDepth: number;
  sources: string[];
}

// =====================================================
// PATIENT VIEW COMPONENT
// =====================================================

interface PatientViewProps {
  insights: TwinsphereInsight[];
  maturityLevel: number;
}

function PatientView({ insights, maturityLevel }: PatientViewProps) {
  const [expandedInsight, setExpandedInsight] = useState<string | null>(null);
  
  if (insights.length === 0) {
    return (
      <div className="text-center py-8">
        <Brain className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
        <p className="text-muted-foreground text-sm">
          {maturityLevel < 0.3 
            ? "Your Digital Twin is still learning. Insights will appear as more data is collected."
            : "No new insights available at this time."}
        </p>
        <div className="mt-4">
          <Badge variant="outline" className="text-xs">
            Model Maturity: {Math.round(maturityLevel * 100)}%
          </Badge>
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      {/* Plain-language summary */}
      <Card className="bg-gradient-to-br from-[hsl(var(--united-gold))]/5 to-transparent border-[hsl(var(--united-gold))]/30">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-[hsl(var(--united-gold))] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[hsl(var(--united-navy))]">
                Your Health Overview
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Based on your recent scans and calibrated data, your Digital Twin has 
                identified {insights.length} pattern{insights.length > 1 ? 's' : ''} worth noting.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Insights in plain language */}
      {insights.map((insight) => (
        <Card 
          key={insight.id}
          className="cursor-pointer hover:border-[hsl(var(--united-gold))]/50 transition-colors"
          onClick={() => setExpandedInsight(expandedInsight === insight.id ? null : insight.id)}
        >
          <CardContent className="py-4">
            {/* Safety badge - Always visible */}
            <div className="flex items-center gap-1.5 mb-2">
              <Badge variant="secondary" className="text-[10px] bg-blue-50 text-blue-700">
                <Info className="h-3 w-3 mr-1" />
                For Information Only
              </Badge>
            </div>
            
            {/* Summary */}
            <div className="flex items-start justify-between">
              <p className="text-sm flex-1 pr-4">{insight.summary}</p>
              {expandedInsight === insight.id ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              )}
            </div>
            
            {/* Expanded details */}
            {expandedInsight === insight.id && (
              <div className="mt-4 pt-4 border-t space-y-3">
                {insight.details.explanation && (
                  <p className="text-sm text-muted-foreground">
                    {insight.details.explanation}
                  </p>
                )}
                
                {/* What this means */}
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-xs font-medium mb-1">What this means:</p>
                  <p className="text-xs text-muted-foreground">
                    This is a modeled observation based on your calibrated measurements. 
                    It's designed to help you understand patterns, not to diagnose any condition.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// =====================================================
// PHYSICIAN VIEW COMPONENT
// =====================================================

interface PhysicianViewProps {
  insights: TwinsphereInsight[];
  maturityLevel: number;
}

function PhysicianView({ insights, maturityLevel }: PhysicianViewProps) {
  const [showOverlay, setShowOverlay] = useState(true);
  
  // Mock observed vs modeled data (in production, this comes from real comparison)
  const divergenceData: ObservedVsModeledData[] = [
    { parameter: 'Heart Rate', observed: 72, modeled: 70, divergence: 2.9, trendDirection: 'stable' },
    { parameter: 'HRV (SDNN)', observed: 45, modeled: 48, divergence: -6.3, trendDirection: 'down' },
    { parameter: 'Stress Index', observed: 35, modeled: 32, divergence: 9.4, trendDirection: 'up' },
  ];
  
  const getDivergenceColor = (divergence: number | null) => {
    if (divergence === null) return 'text-muted-foreground';
    const abs = Math.abs(divergence);
    if (abs > 10) return 'text-amber-600';
    if (abs > 5) return 'text-yellow-600';
    return 'text-green-600';
  };
  
  const getTrendIcon = (direction: 'up' | 'down' | 'stable') => {
    switch (direction) {
      case 'up': return <TrendingUp className="h-3.5 w-3.5" />;
      case 'down': return <TrendingDown className="h-3.5 w-3.5" />;
      default: return <Minus className="h-3.5 w-3.5" />;
    }
  };
  
  return (
    <div className="space-y-4">
      {/* Overlay toggle */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
        <div className="flex items-center gap-2">
          {showOverlay ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          <Label className="text-sm">Twinsphere Overlay</Label>
        </div>
        <Switch checked={showOverlay} onCheckedChange={setShowOverlay} />
      </div>
      
      {showOverlay && (
        <>
          {/* Observed vs Modeled Table */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Observed vs Modeled</CardTitle>
              <CardDescription className="text-xs">
                Divergence between measured values and twin predictions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-2 text-xs font-medium text-muted-foreground border-b pb-2">
                  <span>Parameter</span>
                  <span className="text-right">Observed</span>
                  <span className="text-right">Modeled</span>
                  <span className="text-right">Divergence</span>
                </div>
                {divergenceData.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 text-sm items-center">
                    <span className="truncate">{row.parameter}</span>
                    <span className="text-right font-medium">{row.observed ?? '—'}</span>
                    <span className="text-right text-muted-foreground">{row.modeled ?? '—'}</span>
                    <div className={cn("flex items-center justify-end gap-1", getDivergenceColor(row.divergence))}>
                      {getTrendIcon(row.trendDirection)}
                      <span>{row.divergence !== null ? `${row.divergence > 0 ? '+' : ''}${row.divergence.toFixed(1)}%` : '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Confidence-weighted trajectories */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Trajectory Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights.length > 0 ? (
                insights.map((insight) => (
                  <div 
                    key={insight.id}
                    className="p-3 rounded-lg border-l-4 border-l-[hsl(var(--united-gold))] bg-muted/30"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline" className="text-xs">
                        {insight.insightCategory || insight.insightType}
                      </Badge>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={cn(
                          insight.confidenceScore >= 0.7 ? 'text-green-600' :
                          insight.confidenceScore >= 0.5 ? 'text-yellow-600' :
                          'text-orange-600'
                        )}>
                          {Math.round(insight.confidenceScore * 100)}% conf.
                        </span>
                        <span className="text-muted-foreground">
                          Cal: {Math.round(insight.calibrationDepth * 100)}%
                        </span>
                      </div>
                    </div>
                    <p className="text-sm">{insight.summary}</p>
                    
                    {/* Clinical reasoning trace */}
                    {insight.details.reasoning && (
                      <div className="mt-2 text-xs text-muted-foreground bg-background p-2 rounded">
                        <span className="font-medium">Reasoning: </span>
                        {insight.details.reasoning}
                      </div>
                    )}
                    
                    {/* Input parameters */}
                    {insight.inputParameters.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {insight.inputParameters.map((param, idx) => (
                          <Badge key={idx} variant="secondary" className="text-[10px]">
                            {param}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  <Info className="h-5 w-5 mx-auto mb-2" />
                  Model maturity: {Math.round(maturityLevel * 100)}%. 
                  Trajectories available after sufficient calibrated data.
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
      
      {/* Always-visible safety notice */}
      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
        <div className="flex gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800 dark:text-amber-300">
            <p className="font-medium mb-1">Clinical Advisory</p>
            <p className="text-amber-600 dark:text-amber-400">
              Twinsphere outputs are modeled indicators for clinical context only. 
              They do not constitute diagnoses and should not trigger clinical actions without physician judgment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

interface AcuVitalTwinsphereAIPanelProps {
  role?: 'patient' | 'physician';
}

export function AcuVitalTwinsphereAIPanel({ role = 'patient' }: AcuVitalTwinsphereAIPanelProps) {
  const { user } = useAuth();
  const { insights, isLoading: insightsLoading } = useTwinsphereInsights(user?.id, role);
  const { maturityLevel, isLoading: longitudinalLoading } = useLongitudinalState(user?.id);
  
  const isLoading = insightsLoading || longitudinalLoading;
  
  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="pb-2">
          <div className="h-5 bg-muted rounded w-1/3" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="h-16 bg-muted rounded" />
            <div className="h-16 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="border-[hsl(var(--united-gold))]/30">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            AI Interpretation
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {role === 'physician' ? 'Clinical View' : 'Patient View'}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Twinsphere-enhanced insights based on calibrated measurements
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={role} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="patient">Patient</TabsTrigger>
            <TabsTrigger value="physician">Physician</TabsTrigger>
          </TabsList>
          
          <TabsContent value="patient">
            <PatientView insights={insights} maturityLevel={maturityLevel} />
          </TabsContent>
          
          <TabsContent value="physician">
            <PhysicianView insights={insights} maturityLevel={maturityLevel} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default AcuVitalTwinsphereAIPanel;
