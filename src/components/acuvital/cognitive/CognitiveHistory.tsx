import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Calendar, TrendingUp, TrendingDown, Minus, Brain } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';

interface CompositeScore {
  id: string;
  memory_index: number;
  attention_index: number;
  language_index: number;
  executive_index: number;
  composite_index: number;
  clinician_validated: boolean;
  created_at: string;
}

export const CognitiveHistory: React.FC = () => {
  const [history, setHistory] = useState<CompositeScore[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('cognitive_composite_scores')
        .select('*')
        .eq('user_id', user.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error loading history:', error);
      toast({
        title: "Error",
        description: "Failed to load assessment history",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getTrendIcon = (currentScore: number, previousScore?: number) => {
    if (!previousScore) return <Minus className="h-4 w-4 text-muted-foreground" />;
    if (currentScore > previousScore) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (currentScore < previousScore) return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Assessment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm sm:text-base">No previous assessments found</p>
            <p className="text-xs sm:text-sm mt-2">Complete your first assessment to see history and trends</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
            Assessment History ({history.length} total)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4">
          {history.map((assessment, index) => {
            const previousAssessment = history[index + 1];
            return (
              <div 
                key={assessment.id}
                className="p-3 sm:p-4 border rounded-lg hover:border-primary transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="text-xs sm:text-sm text-muted-foreground">
                      {new Date(assessment.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    {assessment.clinician_validated && (
                      <Badge variant="default" className="text-xs">Validated</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-2xl sm:text-3xl font-bold ${getScoreColor(assessment.composite_index)}`}>
                      {Math.round(assessment.composite_index)}
                    </span>
                    {getTrendIcon(assessment.composite_index, previousAssessment?.composite_index)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {/* Memory */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Memory</span>
                      <span className="font-semibold">{Math.round(assessment.memory_index)}</span>
                    </div>
                    <Progress value={assessment.memory_index} className="h-1.5" />
                  </div>

                  {/* Attention */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Attention</span>
                      <span className="font-semibold">{Math.round(assessment.attention_index)}</span>
                    </div>
                    <Progress value={assessment.attention_index} className="h-1.5" />
                  </div>

                  {/* Language */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Language</span>
                      <span className="font-semibold">{Math.round(assessment.language_index)}</span>
                    </div>
                    <Progress value={assessment.language_index} className="h-1.5" />
                  </div>

                  {/* Executive */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Executive</span>
                      <span className="font-semibold">{Math.round(assessment.executive_index)}</span>
                    </div>
                    <Progress value={assessment.executive_index} className="h-1.5" />
                  </div>
                </div>

                {previousAssessment && (
                  <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
                    Change from previous: 
                    <span className={`ml-2 font-semibold ${
                      assessment.composite_index > previousAssessment.composite_index ? 'text-green-600' :
                      assessment.composite_index < previousAssessment.composite_index ? 'text-red-600' :
                      'text-muted-foreground'
                    }`}>
                      {assessment.composite_index > previousAssessment.composite_index ? '+' : ''}
                      {Math.round(assessment.composite_index - previousAssessment.composite_index)}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {history.length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm sm:text-base">Trend Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-xs sm:text-sm text-muted-foreground">
              <div className="flex justify-between">
                <span>Latest Score:</span>
                <span className="font-semibold">{Math.round(history[0].composite_index)}</span>
              </div>
              <div className="flex justify-between">
                <span>Average Score:</span>
                <span className="font-semibold">
                  {Math.round(history.reduce((sum, h) => sum + h.composite_index, 0) / history.length)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Best Score:</span>
                <span className="font-semibold text-green-600">
                  {Math.round(Math.max(...history.map(h => h.composite_index)))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
