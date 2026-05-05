import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  Clock, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Eye
} from 'lucide-react';
import { useRespiratorySessions, RespiratorySession } from '@/hooks/useRespiratorySessions';
import { RespiratorySessionDetail } from './RespiratorySessionDetail';
import { format } from 'date-fns';

interface RespiratorySessionListProps {
  patientId?: string;
  onViewSession: (sessionId: string) => void;
}

export const RespiratorySessionList: React.FC<RespiratorySessionListProps> = ({
  patientId,
  onViewSession
}) => {
  const { sessions, isLoading } = useRespiratorySessions(patientId);
  const [selectedSession, setSelectedSession] = useState<RespiratorySession | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleViewSession = (session: RespiratorySession) => {
    setSelectedSession(session);
    setDetailOpen(true);
    onViewSession(session.id);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'processing':
        return <Badge variant="secondary"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Processing</Badge>;
      case 'failed':
        return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  const getRiskBadge = (riskLevel: string | null) => {
    if (!riskLevel) return null;
    
    const colors = {
      low: 'bg-green-500/10 text-green-600 dark:text-green-400',
      medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
      high: 'bg-red-500/10 text-red-600 dark:text-red-400'
    };
    
    return (
      <Badge variant="outline" className={colors[riskLevel as keyof typeof colors] || ''}>
        {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recording Sessions
            {sessions.length > 0 && (
              <Badge variant="secondary" className="ml-auto">{sessions.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {sessions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No recording sessions yet</p>
              <p className="text-xs mt-1">Start a capture to create your first session</p>
            </div>
          ) : (
            <ScrollArea className="h-[350px]">
              <div className="space-y-2 p-3">
                {sessions.map((session) => {
                  const aiResult = session.ai_results?.[0];
                  
                  return (
                    <div
                      key={session.id}
                      className="p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {getStatusBadge(session.status)}
                            {aiResult && getRiskBadge(aiResult.risk_level)}
                          </div>
                          
                          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(session.session_date), 'MMM d, yyyy HH:mm')}
                            </span>
                            {session.recording_duration_seconds && (
                              <span>{session.recording_duration_seconds}s</span>
                            )}
                            {session.quality_score && (
                              <span className="flex items-center gap-1">
                                <TrendingUp className="h-3 w-3" />
                                {session.quality_score}% quality
                              </span>
                            )}
                          </div>

                          {aiResult && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                              <MetricItem 
                                label="RR" 
                                value={`${aiResult.respiratory_rate?.toFixed(0) || '--'}`}
                                unit="bpm"
                              />
                              <MetricItem 
                                label="Depth" 
                                value={`${((aiResult.breath_depth_index || 0) * 100).toFixed(0)}`}
                                unit="%"
                              />
                              <MetricItem 
                                label="I:E Ratio" 
                                value={`${aiResult.inhalation_exhalation_ratio?.toFixed(1) || '--'}`}
                              />
                              <MetricItem 
                                label="Regularity" 
                                value={`${((aiResult.breath_cycle_regularity || 0) * 100).toFixed(0)}`}
                                unit="%"
                              />
                            </div>
                          )}

                          {/* Sound Detections */}
                          {aiResult && (aiResult.wheeze_detected || aiResult.crackle_detected || aiResult.stridor_detected) && (
                            <div className="flex items-center gap-2 mt-2">
                              <AlertTriangle className="h-4 w-4 text-yellow-500" />
                              <span className="text-xs text-yellow-600 dark:text-yellow-400">
                                Detected: 
                                {aiResult.wheeze_detected && ' Wheeze'}
                                {aiResult.crackle_detected && ' Crackle'}
                                {aiResult.stridor_detected && ' Stridor'}
                              </span>
                            </div>
                          )}
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewSession(session)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Session Detail Dialog */}
      {selectedSession && (
        <RespiratorySessionDetail
          session={selectedSession}
          open={detailOpen}
          onOpenChange={setDetailOpen}
        />
      )}
    </>
  );
};

interface MetricItemProps {
  label: string;
  value: string;
  unit?: string;
}

const MetricItem: React.FC<MetricItemProps> = ({ label, value, unit }) => (
  <div className="text-center p-2 bg-muted/50 rounded">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="text-sm font-semibold">
      {value}
      {unit && <span className="text-xs font-normal text-muted-foreground ml-0.5">{unit}</span>}
    </p>
  </div>
);