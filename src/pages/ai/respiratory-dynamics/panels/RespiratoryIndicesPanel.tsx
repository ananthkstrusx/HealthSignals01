import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  HeartPulse, 
  Activity, 
  AlertTriangle,
  ShieldAlert,
  Thermometer,
  Stethoscope,
  MapPin,
  Wind
} from 'lucide-react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { RiskLevel, RespiratoryDistressIndex, InfectiousRiskIndicator } from '../types/RespiratoryState';

const riskColors: Record<RiskLevel, { bg: string; text: string; border: string }> = {
  low: { bg: 'bg-green-100 dark:bg-green-950/30', text: 'text-green-700 dark:text-green-300', border: 'border-green-200 dark:border-green-800' },
  medium: { bg: 'bg-yellow-100 dark:bg-yellow-950/30', text: 'text-yellow-700 dark:text-yellow-300', border: 'border-yellow-200 dark:border-yellow-800' },
  high: { bg: 'bg-orange-100 dark:bg-orange-950/30', text: 'text-orange-700 dark:text-orange-300', border: 'border-orange-200 dark:border-orange-800' },
  critical: { bg: 'bg-red-100 dark:bg-red-950/30', text: 'text-red-700 dark:text-red-300', border: 'border-red-200 dark:border-red-800' }
};

export const RespiratoryIndicesPanel: React.FC = () => {
  const { selectedPatient } = useRespiratoryPanels();
  const { user } = useAuth();

  // Fetch latest respiratory indices
  const { data: indices, isLoading } = useQuery({
    queryKey: ['respiratory-indices', selectedPatient?.id, user?.id],
    queryFn: async () => {
      if (!user?.id || !selectedPatient?.id) return null;

      // Fetch latest AI results
      const { data: sessions, error } = await supabase
        .from('respiratory_sessions')
        .select('id, created_at')
        .eq('patient_id', selectedPatient.id)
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
      const rrScore = Math.min(100, Math.max(0, 100 - Math.abs((latest.respiratory_rate || 16) - 16) * 5));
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
        geoWeighting: 1.0, // Default, would be adjusted by location
        overallRisk: pneumoniaProb > 0.3 ? 'high' : pneumoniaProb > 0.15 ? 'medium' : 'low'
      };

      return { rdi, infectiousRisk };
    },
    enabled: !!user?.id && !!selectedPatient?.id
  });

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <HeartPulse className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select a Patient</h3>
          <p className="text-sm text-muted-foreground text-center">
            Select a patient to view respiratory risk indices.
          </p>
        </CardContent>
      </Card>
    );
  }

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
      {/* Header */}
      <Card className="bg-gradient-to-r from-red-500/5 to-red-500/10 border-red-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-red-600" />
            Respiratory Risk Indices
          </CardTitle>
          <CardDescription>
            {selectedPatient.patient_name} - FRDE™ Composite Risk Scoring
          </CardDescription>
        </CardHeader>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="py-8">
            <div className="flex items-center justify-center">
              <Activity className="h-6 w-6 animate-pulse text-primary" />
              <span className="ml-2">Calculating risk indices...</span>
            </div>
          </CardContent>
        </Card>
      ) : indices ? (
        <>
          {/* Respiratory Distress Index (RDI) */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4" />
                    Respiratory Distress Index (RDI)
                  </CardTitle>
                  <CardDescription>Composite respiratory health score (0-100)</CardDescription>
                </div>
                {getRiskBadge(indices.rdi.riskLevel)}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Main Score Gauge */}
              <div className="flex items-center justify-center">
                <div className="relative w-40 h-40">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      className="text-muted/20"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={`${(indices.rdi.score / 100) * 314} 314`}
                      className={`${
                        indices.rdi.score > 70 ? 'text-green-500' :
                        indices.rdi.score > 50 ? 'text-yellow-500' :
                        indices.rdi.score > 30 ? 'text-orange-500' : 'text-red-500'
                      }`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">{indices.rdi.score}</span>
                    <span className="text-xs text-muted-foreground">RDI Score</span>
                  </div>
                </div>
              </div>

              {/* Component Breakdown */}
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1 text-sm">
                    <span className="flex items-center gap-2">
                      <Wind className="h-3 w-3" /> Respiratory Rate
                    </span>
                    <span>{indices.rdi.respiratoryRate} bpm</span>
                  </div>
                  <Progress value={Math.min(100, (indices.rdi.respiratoryRate / 30) * 100)} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm">
                    <span>Wheeze Load</span>
                    <span>{Math.round(indices.rdi.wheezeLoad * 100)}%</span>
                  </div>
                  <Progress value={indices.rdi.wheezeLoad * 100} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm">
                    <span>Crackle Load</span>
                    <span>{Math.round(indices.rdi.crackleLoad * 100)}%</span>
                  </div>
                  <Progress value={indices.rdi.crackleLoad * 100} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm">
                    <span>Accessory Muscle Usage</span>
                    <span>{Math.round(indices.rdi.accessoryMuscleUsage * 100)}%</span>
                  </div>
                  <Progress value={indices.rdi.accessoryMuscleUsage * 100} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Infectious Risk Indicator */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Thermometer className="h-4 w-4" />
                    Infectious Risk Indicator
                  </CardTitle>
                  <CardDescription>Infection likelihood probability scores</CardDescription>
                </div>
                {getRiskBadge(indices.infectiousRisk.overallRisk)}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Pneumonia Probability</span>
                    <Badge variant="outline">
                      {Math.round(indices.infectiousRisk.pneumoniaProbability * 100)}%
                    </Badge>
                  </div>
                  <Progress value={indices.infectiousRisk.pneumoniaProbability * 100} className="h-2" />
                </div>

                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">TB Suspicion Score</span>
                    <Badge variant="outline">
                      {Math.round(indices.infectiousRisk.tbSuspicion * 100)}%
                    </Badge>
                  </div>
                  <Progress value={indices.infectiousRisk.tbSuspicion * 100} className="h-2" />
                </div>

                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-primary" />
                    <span className="text-sm">Viral vs Bacterial Tendency</span>
                  </div>
                  <p className="mt-2 font-medium capitalize">{indices.infectiousRisk.viralVsBacterial}</p>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="text-sm">Geo-Risk Weighting</span>
                  </div>
                  <p className="mt-2 font-medium">{indices.infectiousRisk.geoWeighting.toFixed(2)}x</p>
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
                    medical diagnosis. Elevated scores should prompt clinical evaluation by a qualified healthcare 
                    professional. FRDE™ analysis integrates respiratory rate, sound patterns, and pattern recognition 
                    for risk stratification.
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
    </div>
  );
};
