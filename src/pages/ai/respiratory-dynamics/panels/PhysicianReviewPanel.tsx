import React, { useState } from 'react';
import { ClipboardCheck, Clock, CheckCircle, Flag, Wind, AlertTriangle, Activity, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface PendingSession {
  id: string;
  created_at: string;
  patient_id: string;
  user_id: string;
  recording_duration_seconds: number;
  quality_score: number;
  patient_name?: string;
  ai_result?: {
    respiratory_rate: number;
    wheeze_detected: boolean;
    crackle_detected: boolean;
    stridor_detected: boolean;
    risk_level: string;
    confidence_score: number;
    recommendations: string[];
  };
}

export const PhysicianReviewPanel: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedSession, setSelectedSession] = useState<PendingSession | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');

  // Fetch pending sessions for review
  const { data: pendingSessions, isLoading } = useQuery({
    queryKey: ['pending-respiratory-reviews-standalone'],
    queryFn: async () => {
      const { data: sessions, error } = await supabase
        .from('respiratory_sessions')
        .select(`
          id,
          created_at,
          patient_id,
          user_id,
          recording_duration_seconds,
          quality_score
        `)
        .eq('status', 'completed')
        .eq('review_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (!sessions?.length) return [];

      // Fetch AI results and patient names for each session
      const enrichedSessions = await Promise.all(
        sessions.map(async (session) => {
          // Get AI results
          const { data: aiResult } = await supabase
            .from('respiratory_ai_results')
            .select('*')
            .eq('session_id', session.id)
            .maybeSingle();

          // Get patient profile
          const patientId = session.patient_id || session.user_id;
          const { data: profile } = await supabase
            .from('profiles')
            .select('first_name, last_name')
            .eq('id', patientId)
            .maybeSingle();

          return {
            ...session,
            patient_name: profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Unknown Patient',
            ai_result: aiResult ? {
              respiratory_rate: aiResult.respiratory_rate,
              wheeze_detected: aiResult.wheeze_detected,
              crackle_detected: aiResult.crackle_detected,
              stridor_detected: aiResult.stridor_detected,
              risk_level: aiResult.risk_level,
              confidence_score: aiResult.confidence_score,
              recommendations: aiResult.recommendations || [],
            } : undefined,
          };
        })
      );

      return enrichedSessions as PendingSession[];
    },
    enabled: !!user?.id,
  });

  // Mutation to approve session
  const approveMutation = useMutation({
    mutationFn: async ({ sessionId }: { sessionId: string }) => {
      const { error } = await supabase
        .from('respiratory_sessions')
        .update({
          review_status: 'reviewed',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', sessionId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Session approved and results released to patient');
      queryClient.invalidateQueries({ queryKey: ['pending-respiratory-reviews-standalone'] });
      setSelectedSession(null);
      setReviewNotes('');
    },
    onError: () => {
      toast.error('Failed to approve session');
    },
  });

  // Mutation to flag session
  const flagMutation = useMutation({
    mutationFn: async ({ sessionId }: { sessionId: string }) => {
      const { error } = await supabase
        .from('respiratory_sessions')
        .update({
          review_status: 'flagged',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', sessionId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Session flagged for follow-up');
      queryClient.invalidateQueries({ queryKey: ['pending-respiratory-reviews-standalone'] });
      setSelectedSession(null);
      setReviewNotes('');
    },
    onError: () => {
      toast.error('Failed to flag session');
    },
  });

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300';
      case 'medium': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-300';
      case 'high': return 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300';
      case 'critical': return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Activity className="h-6 w-6 animate-pulse text-primary" />
          <span className="ml-2">Loading pending reviews...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-purple-600" />
                Physician Review Queue
              </CardTitle>
              <CardDescription>
                Review and approve respiratory analysis results before patient visibility
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-purple-50 dark:bg-purple-950/30">
              {pendingSessions?.length || 0} Pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {!pendingSessions?.length ? (
            <div className="flex flex-col items-center justify-center py-12">
              <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2">All Caught Up!</h3>
              <p className="text-sm text-muted-foreground text-center">
                No respiratory sessions pending review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Pending Sessions List */}
              <div className="grid gap-3">
                {pendingSessions.map((session) => (
                  <Card
                    key={session.id}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedSession?.id === session.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => setSelectedSession(session)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-muted">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium">{session.patient_name}</p>
                            <p className="text-xs text-muted-foreground">
                              <Clock className="h-3 w-3 inline mr-1" />
                              {format(new Date(session.created_at), 'MMM d, yyyy h:mm a')}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {session.ai_result && (
                            <>
                              <Badge className={getRiskColor(session.ai_result.risk_level)}>
                                {session.ai_result.risk_level}
                              </Badge>
                              {(session.ai_result.wheeze_detected || session.ai_result.crackle_detected) && (
                                <AlertTriangle className="h-4 w-4 text-amber-500" />
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Selected Session Detail */}
              {selectedSession && (
                <Card className="mt-4 border-2 border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Wind className="h-4 w-4" />
                      Review: {selectedSession.patient_name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedSession.ai_result && (
                      <>
                        {/* AI Results Summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="p-3 bg-muted/50 rounded-lg text-center">
                            <p className="text-2xl font-bold">{selectedSession.ai_result.respiratory_rate}</p>
                            <p className="text-xs text-muted-foreground">Resp Rate</p>
                          </div>
                          <div className="p-3 bg-muted/50 rounded-lg text-center">
                            <p className="text-2xl font-bold">
                              {Math.round((selectedSession.ai_result.confidence_score || 0) * 100)}%
                            </p>
                            <p className="text-xs text-muted-foreground">Confidence</p>
                          </div>
                          <div className="p-3 bg-muted/50 rounded-lg text-center">
                            <p className="text-2xl font-bold">{selectedSession.recording_duration_seconds}s</p>
                            <p className="text-xs text-muted-foreground">Duration</p>
                          </div>
                          <div className="p-3 bg-muted/50 rounded-lg text-center">
                            <p className="text-2xl font-bold">{selectedSession.quality_score || '--'}%</p>
                            <p className="text-xs text-muted-foreground">Quality</p>
                          </div>
                        </div>

                        {/* Sound Detection */}
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={selectedSession.ai_result.wheeze_detected ? "destructive" : "outline"}>
                            Wheeze: {selectedSession.ai_result.wheeze_detected ? 'Yes' : 'No'}
                          </Badge>
                          <Badge variant={selectedSession.ai_result.crackle_detected ? "destructive" : "outline"}>
                            Crackle: {selectedSession.ai_result.crackle_detected ? 'Yes' : 'No'}
                          </Badge>
                          <Badge variant={selectedSession.ai_result.stridor_detected ? "destructive" : "outline"}>
                            Stridor: {selectedSession.ai_result.stridor_detected ? 'Yes' : 'No'}
                          </Badge>
                        </div>

                        {/* AI Recommendations */}
                        {selectedSession.ai_result.recommendations?.length > 0 && (
                          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                            <p className="text-sm font-medium mb-2">AI Recommendations:</p>
                            <ul className="text-sm space-y-1">
                              {(Array.isArray(selectedSession.ai_result.recommendations) 
                                ? selectedSession.ai_result.recommendations 
                                : []
                              ).map((rec, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-blue-600">•</span>
                                  {rec}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    )}

                    {/* Review Notes */}
                    <div>
                      <label className="text-sm font-medium mb-2 block">Review Notes (Optional)</label>
                      <Textarea
                        placeholder="Add any clinical observations or notes..."
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        rows={3}
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <Button
                        className="flex-1"
                        onClick={() => approveMutation.mutate({ sessionId: selectedSession.id })}
                        disabled={approveMutation.isPending}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve & Release
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 border-amber-500 text-amber-600 hover:bg-amber-50"
                        onClick={() => flagMutation.mutate({ sessionId: selectedSession.id })}
                        disabled={flagMutation.isPending}
                      >
                        <Flag className="h-4 w-4 mr-2" />
                        Flag for Follow-up
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
