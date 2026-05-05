import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Activity,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Video,
  Wind,
  Loader2,
  XCircle,
  Stethoscope
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { RespiratorySession, RespiratoryAIResult } from '@/hooks/useRespiratorySessions';
import { format } from 'date-fns';

interface RespiratorySessionDetailProps {
  session: RespiratorySession;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const RespiratorySessionDetail: React.FC<RespiratorySessionDetailProps> = ({
  session,
  open,
  onOpenChange
}) => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoadingVideo, setIsLoadingVideo] = useState(false);

  const aiResult = session.ai_results?.[0];

  // Get signed URL for video playback
  useEffect(() => {
    const getSignedUrl = async () => {
      if (!session.video_file_url) return;
      
      setIsLoadingVideo(true);
      try {
        // Check if it's already a full URL or just a path
        const isFullUrl = session.video_file_url.startsWith('http');
        
        if (!isFullUrl) {
          const { data, error } = await supabase.storage
            .from('respiratory-recordings')
            .createSignedUrl(session.video_file_url, 3600);
          
          if (data && !error) {
            setVideoUrl(data.signedUrl);
          }
        } else {
          setVideoUrl(session.video_file_url);
        }
      } catch (error) {
        console.error('Error getting video URL:', error);
      } finally {
        setIsLoadingVideo(false);
      }
    };

    if (open) {
      getSignedUrl();
    }
  }, [session.video_file_url, open]);

  const getRiskBadge = (riskLevel: string | null) => {
    switch (riskLevel) {
      case 'low':
        return <Badge variant="outline" className="text-green-600 border-green-600">Low Risk</Badge>;
      case 'medium':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Medium Risk</Badge>;
      case 'high':
        return <Badge variant="destructive">High Risk</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" /> Completed</Badge>;
      case 'processing':
        return <Badge variant="secondary"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Processing</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wind className="h-5 w-5" />
            Session Analysis Results
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Session Overview */}
          <div className="flex flex-wrap items-center gap-3">
            {getStatusBadge(session.status)}
            {aiResult && getRiskBadge(aiResult.risk_level)}
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              {format(new Date(session.session_date), 'PPpp')}
            </div>
            {session.patient && (
              <Badge variant="outline">
                Patient: {session.patient.patient_name}
              </Badge>
            )}
          </div>

          {/* Video Playback */}
          {session.video_file_url && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Video className="h-4 w-4" />
                  Recording
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingVideo ? (
                  <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : videoUrl ? (
                  <video
                    src={videoUrl}
                    controls
                    className="w-full aspect-video rounded-lg bg-black"
                  />
                ) : (
                  <div className="aspect-video bg-muted rounded-lg flex items-center justify-center text-muted-foreground">
                    Video unavailable
                  </div>
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  Duration: {session.recording_duration_seconds}s • Quality Score: {session.quality_score}%
                </p>
              </CardContent>
            </Card>
          )}

          {/* AI Analysis Results */}
          {aiResult ? (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Respiratory Metrics
                  </CardTitle>
                  <CardDescription>
                    FRDE™ v{aiResult.model_version || '1.0'} Analysis • Confidence: {Math.round((aiResult.confidence_score || 0) * 100)}%
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <MetricCard
                      label="Respiratory Rate"
                      value={aiResult.respiratory_rate}
                      unit="bpm"
                      normalRange="12-20"
                      isAbnormal={aiResult.respiratory_rate ? (aiResult.respiratory_rate < 12 || aiResult.respiratory_rate > 20) : false}
                    />
                    <MetricCard
                      label="RR Variability"
                      value={aiResult.respiratory_rate_variability}
                      unit=""
                      normalRange="1.5-3.5"
                    />
                    <MetricCard
                      label="Breath Depth Index"
                      value={aiResult.breath_depth_index ? Math.round(aiResult.breath_depth_index * 100) : null}
                      unit="%"
                      normalRange="70-95"
                    />
                    <MetricCard
                      label="I:E Ratio"
                      value={aiResult.inhalation_exhalation_ratio}
                      unit=""
                      normalRange="1.0-1.5"
                    />
                    <MetricCard
                      label="Cycle Regularity"
                      value={aiResult.breath_cycle_regularity ? Math.round(aiResult.breath_cycle_regularity * 100) : null}
                      unit="%"
                      normalRange="80-95"
                    />
                    <MetricCard
                      label="Signal Quality"
                      value={aiResult.signal_quality_score}
                      unit="%"
                      normalRange=">70"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Sound Detection */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Stethoscope className="h-4 w-4" />
                    Adventitious Sounds
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <SoundIndicator 
                      label="Wheeze" 
                      detected={aiResult.wheeze_detected} 
                    />
                    <SoundIndicator 
                      label="Crackle" 
                      detected={aiResult.crackle_detected} 
                    />
                    <SoundIndicator 
                      label="Stridor" 
                      detected={aiResult.stridor_detected} 
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Recommendations */}
              {aiResult.recommendations && aiResult.recommendations.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Clinical Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {aiResult.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No analysis results available for this session</p>
              </CardContent>
            </Card>
          )}

          {/* Session Notes */}
          {session.notes && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{session.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface MetricCardProps {
  label: string;
  value: number | null;
  unit: string;
  normalRange: string;
  isAbnormal?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, unit, normalRange, isAbnormal }) => (
  <div className={`p-3 rounded-lg border ${isAbnormal ? 'border-yellow-500/50 bg-yellow-500/5' : 'bg-muted/30'}`}>
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-2xl font-bold mt-1">
      {value !== null ? `${value}${unit}` : '--'}
    </p>
    <p className="text-xs text-muted-foreground">Normal: {normalRange}</p>
  </div>
);

interface SoundIndicatorProps {
  label: string;
  detected: boolean;
}

const SoundIndicator: React.FC<SoundIndicatorProps> = ({ label, detected }) => (
  <div className={`p-3 rounded-lg border text-center ${
    detected 
      ? 'border-yellow-500/50 bg-yellow-500/10' 
      : 'border-green-500/50 bg-green-500/10'
  }`}>
    {detected ? (
      <AlertTriangle className="h-6 w-6 mx-auto text-yellow-500" />
    ) : (
      <CheckCircle2 className="h-6 w-6 mx-auto text-green-500" />
    )}
    <p className="text-sm font-medium mt-2">{label}</p>
    <p className={`text-xs ${detected ? 'text-yellow-600' : 'text-green-600'}`}>
      {detected ? 'Detected' : 'Not Detected'}
    </p>
  </div>
);