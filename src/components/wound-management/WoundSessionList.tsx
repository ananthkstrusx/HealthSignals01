import React from 'react';
import { Calendar, Image, TrendingUp, AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useWoundSessions } from '@/hooks/useWoundSessions';

interface WoundSessionListProps {
  patientId?: string;
}

export const WoundSessionList: React.FC<WoundSessionListProps> = ({ patientId }) => {
  const navigate = useNavigate();
  const { data: sessions, isLoading, error } = useWoundSessions(patientId);

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const getTrajectoryIcon = (trajectory: string) => {
    switch (trajectory) {
      case 'good': return <TrendingUp className="h-4 w-4 text-green-500 dark:text-green-400" />;
      case 'slow': return <AlertTriangle className="h-4 w-4 text-red-500 dark:text-red-400" />;
      default: return <TrendingUp className="h-4 w-4 text-amber-500 dark:text-amber-400" />;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-3" />
          <p className="text-destructive">Failed to load sessions</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {sessions?.map((session) => (
        <Card 
          key={session.id}
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate(`/wound-management/session/${session.id}`)}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base truncate">
                  {session.patient_name}
                </CardTitle>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formatTimestamp(session.session_timestamp)}</span>
                </div>
              </div>
              <Badge variant={getRiskColor(session.infection_risk || 'low') as any} className="flex-shrink-0">
                {session.infection_risk || 'low'} risk
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Location</p>
                <p className="font-medium">{session.location_on_body || 'Not specified'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Area</p>
                <p className="font-medium">{session.area_cm2 ? `${session.area_cm2} cm²` : '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">PUSH Score</p>
                <p className="font-medium">{session.push_score ?? '—'}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Healing</p>
                <div className="flex items-center gap-1.5">
                  {getTrajectoryIcon(session.healing_trajectory || 'unknown')}
                  <span className="font-medium capitalize">{session.healing_trajectory || 'Unknown'}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {(!sessions || sessions.length === 0) && (
        <Card>
          <CardContent className="py-8 text-center">
            <Image className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No assessment sessions yet</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
