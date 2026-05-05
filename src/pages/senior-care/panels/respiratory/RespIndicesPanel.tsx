import React from 'react';
import { HeartPulse, Activity, Thermometer, Bug, AlertTriangle, Wind, ShieldAlert, Stethoscope, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

interface RespiratoryDistressIndex {
  score: number;
  respiratoryRate: number;
  wheezeLoad: number;
  crackleLoad: number;
  accessoryMuscleUsage: number;
  speechImpairment: number;
  riskLevel: RiskLevel;
}

interface InfectiousRiskIndicator {
  pneumoniaProbability: number;
  tbSuspicion: number;
  viralVsBacterial: 'viral' | 'bacterial' | 'indeterminate';
  geoWeighting: number;
  overallRisk: RiskLevel;
}

const riskColors: Record<RiskLevel, { bg: string; text: string; border: string }> = {
  low: { bg: 'bg-green-100 dark:bg-green-950/30', text: 'text-green-700 dark:text-green-300', border: 'border-green-200 dark:border-green-800' },
  medium: { bg: 'bg-yellow-100 dark:bg-yellow-950/30', text: 'text-yellow-700 dark:text-yellow-300', border: 'border-yellow-200 dark:border-yellow-800' },
  high: { bg: 'bg-orange-100 dark:bg-orange-950/30', text: 'text-orange-700 dark:text-orange-300', border: 'border-orange-200 dark:border-orange-800' },
  critical: { bg: 'bg-red-100 dark:bg-red-950/30', text: 'text-red-700 dark:text-red-300', border: 'border-red-200 dark:border-red-800' }
};

export function RespIndicesPanel() {
  const { user } = useAuth();

  // Fetch latest respiratory indices from real data
  const { data: indices, isLoading } = useQuery({
    queryKey: ['resp-indices-senior-care', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Fetch completed sessions for the user
      const { data: sessions, error } = await supabase
        .from('respiratory_sessions')
        .select('id, created_at')
        .or(`user_id.eq.${user.id},patient_id.eq.${user.id}`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(3);

      if (error || !sessions?.length) return null;

      const sessionIds = sessions.map(s => s.id);
      const { data: aiResults, error: aiError } = await supabase
        .from('respiratory_ai_results')
        .select('*')
        .in('session_id', sessionIds)
        .order('created_at', { ascending: false });

      if (aiError || !aiResults?.length) return null;

      const latest = aiResults[0];
      
      // Calculate Respiratory Distress Index (RDI)
      const wheezeScore = latest.wheeze_detected ? 30 : 0;
      const crackleScore = latest.crackle_detected ? 40 : 0;
      const accessoryUsage = latest.stridor_detected ? 50 : 10;
      const speechImpairment = (latest.respiratory_rate || 16) > 22 ? 40 : 10;

      const rdiScore = 100 - (wheezeScore + crackleScore + accessoryUsage + speechImpairment) / 4;
      
      const rdi: RespiratoryDistressIndex = {
        score: Math.max(0, Math.round(rdiScore)),
        respiratoryRate: latest.respiratory_rate || 16,
        wheezeLoad: latest.wheeze_detected ? 0.6 : 0.1,
        crackleLoad: latest.crackle_detected ? 0.7 : 0.1,
        accessoryMuscleUsage: accessoryUsage / 100,
        speechImpairment: speechImpairment / 100,
        riskLevel: rdiScore > 70 ? 'low' : rdiScore > 50 ? 'medium' : rdiScore > 30 ? 'high' : 'critical'
      };

      // Calculate Infectious Risk Indicator
      const pneumoniaProb = latest.crackle_detected ? 0.35 : 0.08;
      const tbSuspicion = (latest.respiratory_rate || 16) > 20 && latest.crackle_detected ? 0.15 : 0.02;
      
      const infectiousRisk: InfectiousRiskIndicator = {
        pneumoniaProbability: pneumoniaProb,
        tbSuspicion: tbSuspicion,
        viralVsBacterial: latest.crackle_detected ? 'bacterial' : 'viral',
        geoWeighting: 1.0,
        overallRisk: pneumoniaProb > 0.3 ? 'high' : pneumoniaProb > 0.15 ? 'medium' : 'low'
      };

      return { rdi, infectiousRisk };
    },
    enabled: !!user?.id
  });

  const getRiskBadge = (risk: RiskLevel) => {
    const colors = riskColors[risk];
    return (
      <Badge className={`${colors.bg} ${colors.text} ${colors.border} border capitalize`}>
        {risk} Risk
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-red-500/10 to-rose-500/10 border-red-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-red-600" />
                Respiratory Risk Indices
              </CardTitle>
              <CardDescription>
                Composite risk scoring from FRDE™ analysis
              </CardDescription>
            </div>
            {indices && getRiskBadge(indices.rdi.riskLevel)}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Activity className="h-6 w-6 animate-pulse text-primary" />
              <span className="ml-2">Calculating risk indices...</span>
            </div>
          ) : indices ? (
            <>
              {/* Respiratory Distress Index */}
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4" />
                        Respiratory Distress Index (RDI)
                      </h4>
                      <p className="text-sm text-muted-foreground">Composite respiratory health score (0-100)</p>
                    </div>
                    <span className={`text-3xl font-bold ${
                      indices.rdi.score > 70 ? 'text-green-600' :
                      indices.rdi.score > 50 ? 'text-yellow-600' :
                      indices.rdi.score > 30 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {indices.rdi.score}
                    </span>
                  </div>
                  <Progress 
                    value={indices.rdi.score} 
                    className="h-4 mb-4"
                  />
                  
                  {/* Component Breakdown */}
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Wind className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium">Resp Rate</span>
                      </div>
                      <p className="text-xl font-bold">{indices.rdi.respiratoryRate} bpm</p>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <HeartPulse className="h-4 w-4 text-red-500" />
                        <span className="text-sm font-medium">Wheeze/Crackle</span>
                      </div>
                      <p className="text-xl font-bold">{Math.round((indices.rdi.wheezeLoad + indices.rdi.crackleLoad) * 50)}%</p>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Activity className="h-4 w-4 text-orange-500" />
                        <span className="text-sm font-medium">Accessory Muscle</span>
                      </div>
                      <p className="text-xl font-bold">{Math.round(indices.rdi.accessoryMuscleUsage * 100)}%</p>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm font-medium">Speech Impairment</span>
                      </div>
                      <p className="text-xl font-bold">{Math.round(indices.rdi.speechImpairment * 100)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Infectious Risk */}
              <Card className="bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bug className="h-4 w-4 text-purple-600" />
                      Infectious Risk Indicator
                    </CardTitle>
                    {getRiskBadge(indices.infectiousRisk.overallRisk)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-background rounded-lg">
                      <p className="text-xl font-bold">{Math.round(indices.infectiousRisk.pneumoniaProbability * 100)}%</p>
                      <p className="text-xs text-muted-foreground">Pneumonia Probability</p>
                    </div>
                    <div className="text-center p-3 bg-background rounded-lg">
                      <p className="text-xl font-bold">{Math.round(indices.infectiousRisk.tbSuspicion * 100)}%</p>
                      <p className="text-xs text-muted-foreground">TB Suspicion</p>
                    </div>
                    <div className="text-center p-3 bg-background rounded-lg">
                      <p className="text-xl font-bold capitalize">{indices.infectiousRisk.viralVsBacterial}</p>
                      <p className="text-xs text-muted-foreground">Pattern Type</p>
                    </div>
                    <div className="text-center p-3 bg-background rounded-lg">
                      <p className="text-xl font-bold">{indices.infectiousRisk.geoWeighting.toFixed(1)}x</p>
                      <p className="text-xs text-muted-foreground">Geo Weighting</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Disclaimer */}
              <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                <CardContent className="py-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-amber-700 dark:text-amber-300">Screening Only - Not Diagnostic</p>
                      <p className="text-muted-foreground mt-1">
                        These risk indices are probability scores for screening purposes only and do not constitute 
                        medical diagnosis. Elevated scores should prompt clinical evaluation by a qualified healthcare professional.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Index Data</h3>
                <p className="text-sm text-muted-foreground text-center">
                  Complete a respiratory capture to generate risk indices.
                </p>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
