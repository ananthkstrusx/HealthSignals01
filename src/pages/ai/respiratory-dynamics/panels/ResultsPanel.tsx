import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  Activity,
  Wind,
  Lightbulb,
  Download,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface AIResult {
  id: string;
  session_id: string;
  respiratory_rate: number | null;
  respiratory_rate_variability: number | null;
  breath_depth_index: number | null;
  inhalation_exhalation_ratio: number | null;
  breath_cycle_regularity: number | null;
  wheeze_detected: boolean | null;
  crackle_detected: boolean | null;
  stridor_detected: boolean | null;
  signal_quality_score: number | null;
  risk_level: string | null;
  recommendations: string[] | null;
  confidence_score: number | null;
  model_version: string | null;
  created_at: string;
}

interface SessionWithAI {
  id: string;
  patient_id: string | null;
  recording_duration_seconds: number | null;
  quality_score: number | null;
  status: string | null;
  created_at: string;
  ai_result: AIResult | null;
}

export const ResultsPanel: React.FC = () => {
  const { selectedPatient } = useRespiratoryPanels();
  const { user } = useAuth();

  // Fetch sessions with their AI results
  const { data: sessionsWithAI, isLoading } = useQuery({
    queryKey: ['respiratory-results-with-ai', selectedPatient?.id, user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      // Build query for sessions
      let sessionQuery = supabase
        .from('respiratory_sessions')
        .select('id, patient_id, recording_duration_seconds, quality_score, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (selectedPatient?.id) {
        sessionQuery = sessionQuery.eq('patient_id', selectedPatient.id);
      }
      
      const { data: sessions, error: sessionError } = await sessionQuery.limit(20);
      if (sessionError) throw sessionError;
      if (!sessions || sessions.length === 0) return [];

      // Fetch AI results for these sessions
      const sessionIds = sessions.map(s => s.id);
      const { data: aiResults, error: aiError } = await supabase
        .from('respiratory_ai_results')
        .select('*')
        .in('session_id', sessionIds);

      if (aiError) throw aiError;

      // Map AI results to sessions
      const aiResultsMap = new Map<string, AIResult>();
      (aiResults || []).forEach(r => {
        aiResultsMap.set(r.session_id, r as unknown as AIResult);
      });

      return sessions.map(session => ({
        ...session,
        ai_result: aiResultsMap.get(session.id) || null
      })) as SessionWithAI[];
    },
    enabled: !!user?.id
  });

  const getQualityColor = (score: number | null) => {
    if (!score) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getRiskBadge = (risk: string | null) => {
    if (!risk) return null;
    const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline', className: string }> = {
      low: { variant: 'outline', className: 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border-green-200' },
      medium: { variant: 'outline', className: 'bg-yellow-50 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300 border-yellow-200' },
      high: { variant: 'destructive', className: '' }
    };
    const style = variants[risk.toLowerCase()] || variants.low;
    return (
      <Badge variant={style.variant} className={`capitalize ${style.className}`}>
        {risk} Risk
      </Badge>
    );
  };

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select a Patient</h3>
          <p className="text-sm text-muted-foreground text-center">
            Please select a patient from the Patient Enrollment panel to view their results.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Results & AI Insights
              </CardTitle>
              <CardDescription>
                {selectedPatient.patient_name} - FRDE™ Analysis Results
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" />
              Export Report
            </Button>
          </div>
        </CardHeader>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="py-8">
            <div className="flex items-center justify-center">
              <Activity className="h-6 w-6 animate-pulse text-primary" />
              <span className="ml-2">Loading FRDE™ results...</span>
            </div>
          </CardContent>
        </Card>
      ) : sessionsWithAI && sessionsWithAI.length > 0 ? (
        <div className="space-y-4">
          {sessionsWithAI.map((session) => {
            const ai = session.ai_result;
            
            return (
              <Card key={session.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-base">
                      Session: {format(new Date(session.created_at), 'MMM dd, yyyy HH:mm')}
                    </CardTitle>
                    <div className="flex gap-2">
                      {getRiskBadge(ai?.risk_level)}
                      <Badge variant="outline" className="gap-1">
                        <Brain className="h-3 w-3" />
                        {ai?.model_version || 'FRDE™'}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {ai ? (
                    <>
                      {/* Metrics Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-muted/50 rounded-lg">
                          <Wind className="h-5 w-5 mx-auto mb-1 text-primary" />
                          <p className="text-2xl font-bold">{ai.respiratory_rate || '--'}</p>
                          <p className="text-xs text-muted-foreground">Resp Rate (bpm)</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-lg">
                          <Activity className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                          <p className={`text-2xl font-bold ${getQualityColor(ai.signal_quality_score)}`}>
                            {ai.signal_quality_score || '--'}%
                          </p>
                          <p className="text-xs text-muted-foreground">Signal Quality</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-lg">
                          <TrendingUp className="h-5 w-5 mx-auto mb-1 text-green-500" />
                          <p className="text-2xl font-bold">
                            {ai.breath_depth_index ? `${Math.round(ai.breath_depth_index * 100)}%` : '--'}
                          </p>
                          <p className="text-xs text-muted-foreground">Breath Depth</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-lg">
                          <Brain className="h-5 w-5 mx-auto mb-1 text-purple-500" />
                          <p className="text-2xl font-bold">
                            {ai.confidence_score ? `${Math.round(ai.confidence_score * 100)}%` : '--'}
                          </p>
                          <p className="text-xs text-muted-foreground">AI Confidence</p>
                        </div>
                      </div>

                      {/* Additional Metrics */}
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="p-2 bg-muted/30 rounded text-center">
                          <p className="font-medium">{ai.inhalation_exhalation_ratio?.toFixed(2) || '--'}</p>
                          <p className="text-xs text-muted-foreground">I:E Ratio</p>
                        </div>
                        <div className="p-2 bg-muted/30 rounded text-center">
                          <p className="font-medium">{ai.respiratory_rate_variability?.toFixed(1) || '--'}</p>
                          <p className="text-xs text-muted-foreground">RR Variability</p>
                        </div>
                        <div className="p-2 bg-muted/30 rounded text-center">
                          <p className="font-medium">
                            {ai.breath_cycle_regularity ? `${Math.round(ai.breath_cycle_regularity * 100)}%` : '--'}
                          </p>
                          <p className="text-xs text-muted-foreground">Regularity</p>
                        </div>
                      </div>

                      {/* Sound Detection */}
                      <div className="border-t pt-4">
                        <h4 className="flex items-center gap-2 text-sm font-semibold mb-3">
                          <Activity className="h-4 w-4" />
                          Respiratory Sound Analysis
                        </h4>
                        <div className="flex flex-wrap gap-3">
                          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
                            ai.wheeze_detected 
                              ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300' 
                              : 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                          }`}>
                            {ai.wheeze_detected ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                            Wheeze: {ai.wheeze_detected ? 'Detected' : 'None'}
                          </div>
                          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
                            ai.crackle_detected 
                              ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300' 
                              : 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                          }`}>
                            {ai.crackle_detected ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                            Crackle: {ai.crackle_detected ? 'Detected' : 'None'}
                          </div>
                          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
                            ai.stridor_detected 
                              ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300' 
                              : 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                          }`}>
                            {ai.stridor_detected ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                            Stridor: {ai.stridor_detected ? 'Detected' : 'None'}
                          </div>
                        </div>
                      </div>

                      {/* AI Insights & Recommendations */}
                      <div className="border-t pt-4">
                        <h4 className="flex items-center gap-2 text-sm font-semibold mb-3">
                          <Lightbulb className="h-4 w-4 text-yellow-500" />
                          FRDE™ Clinical Interpretation
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="font-medium text-blue-700 dark:text-blue-300">Analysis Summary</p>
                            <p className="text-muted-foreground mt-1">
                              Respiratory rate of {ai.respiratory_rate} bpm with {ai.breath_cycle_regularity ? `${Math.round(ai.breath_cycle_regularity * 100)}%` : 'normal'} regularity. 
                              {ai.risk_level === 'low' 
                                ? ' Breathing pattern within normal parameters.'
                                : ai.risk_level === 'medium'
                                ? ' Some indicators warrant monitoring.'
                                : ' Elevated risk indicators detected.'}
                            </p>
                          </div>
                          
                          {ai.recommendations && ai.recommendations.length > 0 && (
                            <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                              <p className="font-medium text-green-700 dark:text-green-300">Recommendations</p>
                              <ul className="text-muted-foreground mt-1 list-disc list-inside space-y-1">
                                {ai.recommendations.map((rec: string, i: number) => (
                                  <li key={i}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                        <p className="font-medium text-amber-700 dark:text-amber-300">Processing</p>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        FRDE™ engine is processing this recording. Results will appear shortly.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Activity className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Results Yet</h3>
            <p className="text-sm text-muted-foreground text-center">
              No respiratory sessions found for this patient. Start a capture to generate FRDE™ results.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
