import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Calendar, UserCog, Activity } from 'lucide-react';

interface PatientHeaderProps {
  patientName: string;
  patientId: string;
  sessionDate: string;
  clinician: string;
  sessionSource: 'Live' | 'Uploaded' | 'API';
  aiConfidence: number;
  cognitiveHealthScore: number;
}

export const PatientHeader: React.FC<PatientHeaderProps> = ({
  patientName,
  patientId,
  sessionDate,
  clinician,
  sessionSource,
  aiConfidence,
  cognitiveHealthScore
}) => {
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return 'bg-green-500';
    if (confidence >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="bg-gradient-to-r from-primary/5 to-primary/10">
      <CardContent className="p-4 sm:p-6">
        <div className="space-y-3 sm:space-y-4">
          {/* Patient Info */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                <h2 className="text-lg sm:text-xl font-bold">{patientName}</h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">ID: {patientId}</p>
            </div>
            <Badge variant="outline" className="self-start sm:self-auto">
              {sessionSource}
            </Badge>
          </div>

          {/* Session Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Session:</span>
              <span className="font-medium">{sessionDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <UserCog className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Clinician:</span>
              <span className="font-medium">{clinician}</span>
            </div>
          </div>

          {/* AI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">AI Confidence</span>
                <span className="font-bold">{aiConfidence}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full ${getConfidenceColor(aiConfidence)} transition-all duration-500`}
                  style={{ width: `${aiConfidence}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1">
                  <Activity className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="text-muted-foreground">Cognitive Health</span>
                </div>
                <span className="font-bold">{cognitiveHealthScore}/100</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${cognitiveHealthScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
