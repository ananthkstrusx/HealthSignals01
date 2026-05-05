import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Zap, TrendingUp, Database } from 'lucide-react';

interface TrainingLog {
  id: string;
  training_type: string;
  trigger_table: string;
  trigger_record_id: string;
  status: string;
  batch_size: number;
  metrics?: any;
  error_message?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export const AITrainingMonitor: React.FC = () => {
  const [trainingLogs, setTrainingLogs] = useState<TrainingLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTrainingLogs();
    
    // Set up real-time subscription for training logs
    const channel = supabase
      .channel('ai-training-monitor')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_training_logs'
        },
        (payload) => {
          console.log('Training log update:', payload);
          fetchTrainingLogs(); // Refresh logs when updates occur
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchTrainingLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_training_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setTrainingLogs(data || []);
    } catch (error) {
      console.error('Error fetching training logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'failed':
        return 'bg-red-500';
      case 'in_progress':
        return 'bg-blue-500';
      default:
        return 'bg-yellow-500';
    }
  };

  const getTrainingIcon = (type: string) => {
    return type === 'ml_biomarker' ? <Database className="h-4 w-4" /> : <Brain className="h-4 w-4" />;
  };

  const getMetricsSummary = (log: TrainingLog) => {
    if (!log.metrics) return null;

    if (log.training_type === 'ml_biomarker') {
      return (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>Accuracy: {(log.metrics.accuracy * 100).toFixed(1)}%</div>
          <div>Precision: {(log.metrics.precision * 100).toFixed(1)}%</div>
          <div>Recall: {(log.metrics.recall * 100).toFixed(1)}%</div>
          <div>F1-Score: {(log.metrics.f1_score * 100).toFixed(1)}%</div>
        </div>
      );
    } else {
      return (
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>Accuracy: {(log.metrics.accuracy * 100).toFixed(1)}%</div>
          <div>Perplexity: {log.metrics.perplexity.toFixed(2)}</div>
          <div>BLEU: {(log.metrics.bleu_score * 100).toFixed(1)}%</div>
          <div>ROUGE: {(log.metrics.rouge_score * 100).toFixed(1)}%</div>
        </div>
      );
    }
  };

  const getProgressValue = (status: string) => {
    switch (status) {
      case 'completed':
        return 100;
      case 'failed':
        return 0;
      case 'in_progress':
        return 50;
      case 'initiated':
        return 25;
      default:
        return 0;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            AI Training Monitor
          </CardTitle>
          <CardDescription>Real-time AI model training and fine-tuning status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          AI Training Monitor
          <Badge variant="outline" className="ml-auto">
            {trainingLogs.filter(log => log.status === 'in_progress' || log.status === 'initiated').length} Active
          </Badge>
        </CardTitle>
        <CardDescription>
          Real-time ML training and LLM interpretation triggered by biomarker data ingestion
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {trainingLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No training activities recorded yet. Add biomarker data to trigger AI training.
          </div>
        ) : (
          <div className="space-y-3">
            {trainingLogs.map((log) => (
              <div key={log.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {getTrainingIcon(log.training_type)}
                    <div>
                      <h4 className="font-medium">
                        {log.training_type === 'ml_biomarker' ? 'ML Biomarker Training' : 'LLM Interpretation'}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        Table: {log.trigger_table} • Batch size: {log.batch_size}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(log.status)}>
                    {log.status}
                  </Badge>
                </div>

                <Progress value={getProgressValue(log.status)} className="h-2" />

                {log.status === 'completed' && log.metrics && (
                  <div className="bg-muted p-3 rounded-md">
                    <h5 className="font-medium mb-2 flex items-center gap-1">
                      <TrendingUp className="h-4 w-4" />
                      Performance Metrics
                    </h5>
                    {getMetricsSummary(log)}
                  </div>
                )}

                {log.status === 'failed' && log.error_message && (
                  <div className="bg-red-50 border border-red-200 p-3 rounded-md">
                    <h5 className="font-medium text-red-800 mb-1">Error Details</h5>
                    <p className="text-sm text-red-600">{log.error_message}</p>
                  </div>
                )}

                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Started: {new Date(log.created_at).toLocaleString()}</span>
                  {log.status === 'completed' && (
                    <span>Duration: {log.metadata?.duration_ms}ms</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};