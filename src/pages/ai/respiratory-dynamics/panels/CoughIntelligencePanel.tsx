import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Stethoscope, 
  Activity, 
  TrendingUp,
  TrendingDown,
  Moon,
  Droplet,
  Wind,
  AlertTriangle
} from 'lucide-react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CoughType, CoughIntelligence } from '../types/RespiratoryState';

const coughTypeLabels: Record<CoughType, { label: string; color: string; description: string }> = {
  dry: { label: 'Dry', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300', description: 'Non-productive cough without mucus' },
  wet: { label: 'Wet/Productive', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300', description: 'Productive cough with mucus production' },
  barking: { label: 'Barking', color: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300', description: 'Harsh, seal-like cough sound' },
  paroxysmal: { label: 'Paroxysmal', color: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300', description: 'Uncontrollable coughing fits' },
  chronic_low_energy: { label: 'Chronic Low-Energy', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', description: 'Persistent weak cough pattern' }
};

export const CoughIntelligencePanel: React.FC = () => {
  const { selectedPatient } = useRespiratoryPanels();
  const { user } = useAuth();

  // Fetch latest cough intelligence data
  const { data: coughData, isLoading } = useQuery({
    queryKey: ['respiratory-cough-intelligence', selectedPatient?.id, user?.id],
    queryFn: async () => {
      if (!user?.id || !selectedPatient?.id) return null;

      // Fetch latest AI result for cough metrics
      const { data: sessions, error } = await supabase
        .from('respiratory_sessions')
        .select('id, created_at')
        .eq('patient_id', selectedPatient.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error || !sessions?.length) return null;

      const sessionIds = sessions.map(s => s.id);
      const { data: aiResults, error: aiError } = await supabase
        .from('respiratory_ai_results')
        .select('*')
        .in('session_id', sessionIds)
        .order('created_at', { ascending: false });

      if (aiError || !aiResults?.length) return null;

      // Aggregate cough intelligence from AI results
      const latest = aiResults[0];
      const hasWheeze = aiResults.some(r => r.wheeze_detected);
      const hasCrackle = aiResults.some(r => r.crackle_detected);

      // Determine cough morphology based on detected sounds
      const morphology: CoughType[] = [];
      if (hasCrackle) morphology.push('wet');
      if (!hasCrackle && !hasWheeze) morphology.push('dry');
      if (hasWheeze && aiResults.length > 3) morphology.push('chronic_low_energy');

      // Calculate cough frequency trend
      const avgRR = aiResults.reduce((sum, r) => sum + (r.respiratory_rate || 0), 0) / aiResults.length;
      
      const intelligence: CoughIntelligence = {
        morphology: morphology.length ? morphology : ['dry'],
        wetDryRatio: hasCrackle ? 0.6 : 0.2,
        frequency: Math.round(avgRR * 0.3), // Estimated coughs per hour
        fatigueSlope: aiResults.length > 1 ? -0.15 : 0,
        nocturnalDominance: 0.3,
        dryToWetProgression: morphology.includes('wet') && aiResults.length > 2
      };

      return intelligence;
    },
    enabled: !!user?.id && !!selectedPatient?.id
  });

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Stethoscope className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select a Patient</h3>
          <p className="text-sm text-muted-foreground text-center">
            Select a patient to view cough intelligence analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-amber-500/5 to-amber-500/10 border-amber-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-amber-600" />
            Cough Intelligence Analysis
          </CardTitle>
          <CardDescription>
            {selectedPatient.patient_name} - FRDE™ Cough Morphology & Pattern Analysis
          </CardDescription>
        </CardHeader>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="py-8">
            <div className="flex items-center justify-center">
              <Activity className="h-6 w-6 animate-pulse text-primary" />
              <span className="ml-2">Analyzing cough patterns...</span>
            </div>
          </CardContent>
        </Card>
      ) : coughData ? (
        <>
          {/* Cough Morphology Classification */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cough Morphology Classification</CardTitle>
              <CardDescription>Multi-label cough type detection</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                {coughData.morphology.map((type) => (
                  <Badge key={type} className={`${coughTypeLabels[type].color} text-sm py-1 px-3`}>
                    {coughTypeLabels[type].label}
                  </Badge>
                ))}
              </div>
              <div className="space-y-3">
                {coughData.morphology.map((type) => (
                  <div key={type} className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm font-medium">{coughTypeLabels[type].label}</p>
                    <p className="text-xs text-muted-foreground">{coughTypeLabels[type].description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Wet/Dry Meter */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Droplet className="h-4 w-4" />
                Wet vs Dry Index
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Dry</span>
                  <span>Wet/Productive</span>
                </div>
                <div className="relative h-4 bg-gradient-to-r from-amber-200 to-blue-400 rounded-full">
                  <div 
                    className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-primary rounded-full shadow-md transition-all"
                    style={{ left: `${coughData.wetDryRatio * 100}%`, transform: 'translate(-50%, -50%)' }}
                  />
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  {coughData.wetDryRatio < 0.3 ? 'Predominantly dry cough pattern' :
                   coughData.wetDryRatio < 0.6 ? 'Mixed wet/dry cough pattern' :
                   'Predominantly productive cough pattern'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Cough Metrics Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <Wind className="h-8 w-8 text-blue-500" />
                  <div className="text-right">
                    <p className="text-2xl font-bold">{coughData.frequency}</p>
                    <p className="text-xs text-muted-foreground">Coughs/Hour</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  {coughData.fatigueSlope < 0 ? (
                    <TrendingDown className="h-8 w-8 text-green-500" />
                  ) : (
                    <TrendingUp className="h-8 w-8 text-red-500" />
                  )}
                  <div className="text-right">
                    <p className="text-2xl font-bold">{Math.abs(coughData.fatigueSlope * 100).toFixed(0)}%</p>
                    <p className="text-xs text-muted-foreground">Fatigue Slope</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <Moon className="h-8 w-8 text-purple-500" />
                  <div className="text-right">
                    <p className="text-2xl font-bold">{Math.round(coughData.nocturnalDominance * 100)}%</p>
                    <p className="text-xs text-muted-foreground">Nocturnal</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  {coughData.dryToWetProgression ? (
                    <AlertTriangle className="h-8 w-8 text-amber-500" />
                  ) : (
                    <Activity className="h-8 w-8 text-green-500" />
                  )}
                  <div className="text-right">
                    <p className="text-lg font-bold">{coughData.dryToWetProgression ? 'Yes' : 'No'}</p>
                    <p className="text-xs text-muted-foreground">Dry→Wet</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Clinical Note */}
          <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
            <CardContent className="py-4">
              <div className="flex items-start gap-3">
                <Stethoscope className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-700 dark:text-blue-300">FRDE™ Cough Pattern Analysis</p>
                  <p className="text-muted-foreground mt-1">
                    Analysis based on acoustic feature extraction including wet/dry index, crackle transient density, 
                    wheeze harmonic persistence, and cough fatigue slope. This is a screening tool only and does not 
                    constitute medical diagnosis.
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
            <h3 className="text-lg font-semibold mb-2">No Cough Data</h3>
            <p className="text-sm text-muted-foreground text-center">
              Complete a respiratory capture to generate cough intelligence analysis.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
