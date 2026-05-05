/**
 * Session History Panel
 * 
 * Displays recent circadian rhythm sessions
 * Card format with status badges and quality indicators
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Clock, Sun, Sunrise, Moon, CheckCircle, AlertCircle, Loader2, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import type { CircadianRhythmSession } from '@/types/circadian';

interface SessionHistoryPanelProps {
  sessions: CircadianRhythmSession[];
}

const sessionTypeConfig = {
  morning: { icon: Sunrise, label: 'Morning', color: 'bg-amber-100 text-amber-700 border-amber-300' },
  midday: { icon: Sun, label: 'Midday', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  evening: { icon: Moon, label: 'Evening', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
};

const statusConfig = {
  processed: { icon: CheckCircle, label: 'Processed', color: 'text-green-600' },
  pending: { icon: Loader2, label: 'Processing', color: 'text-amber-500 animate-spin' },
  failed: { icon: AlertCircle, label: 'Failed', color: 'text-red-500' },
};

export function SessionHistoryPanel({ sessions }: SessionHistoryPanelProps) {
  // Get last 7 sessions, sorted by most recent
  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.session_timestamp).getTime() - new Date(a.session_timestamp).getTime())
    .slice(0, 7);

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Clock className="h-5 w-5 text-united-gold" />
                Session History
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Recent circadian rhythm capture sessions
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-united-gold">
              {sessions.length} Total
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Session List */}
      {recentSessions.length === 0 ? (
        <Card className="border-united-blue-light/50">
          <CardContent className="py-8 text-center">
            <Clock className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">No sessions recorded yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Complete SpectraSense scans to build your circadian profile
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {recentSessions.map((session) => {
            const typeConfig = sessionTypeConfig[session.session_type] || sessionTypeConfig.midday;
            const status = statusConfig[session.processing_status as keyof typeof statusConfig] || statusConfig.pending;
            const TypeIcon = typeConfig.icon;
            const StatusIcon = status.icon;
            
            const faceConfidence = session.face_tracking_confidence * 100;
            const motionQuality = (1 - session.motion_artifacts_score) * 100;
            
            return (
              <Card key={session.id} className="border-united-blue-light/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Session Type Icon */}
                    <div className={cn(
                      "p-2 rounded-lg shrink-0",
                      typeConfig.color.split(' ')[0]
                    )}>
                      <TypeIcon className={cn("h-4 w-4", typeConfig.color.split(' ')[1])} />
                    </div>
                    
                    {/* Session Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={cn("text-xs", typeConfig.color)}>
                            {typeConfig.label}
                          </Badge>
                          <StatusIcon className={cn("h-4 w-4", status.color)} />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(session.session_timestamp), { addSuffix: true })}
                        </span>
                      </div>
                      
                      {/* Quality Indicators */}
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        {/* Face Confidence */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Face Tracking</span>
                            <span className={cn(
                              "font-medium",
                              faceConfidence >= 75 ? "text-green-600" : 
                              faceConfidence >= 50 ? "text-amber-600" : "text-red-500"
                            )}>
                              {faceConfidence >= 75 ? 'Good' : faceConfidence >= 50 ? 'Fair' : 'Low'}
                            </span>
                          </div>
                          <Progress 
                            value={faceConfidence} 
                            className={cn(
                              "h-1.5",
                              faceConfidence >= 75 ? "[&>div]:bg-green-500" : 
                              faceConfidence >= 50 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
                            )}
                          />
                        </div>
                        
                        {/* Motion Quality */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Motion Quality</span>
                            <span className={cn(
                              "font-medium",
                              motionQuality >= 70 ? "text-green-600" : 
                              motionQuality >= 50 ? "text-amber-600" : "text-red-500"
                            )}>
                              {motionQuality >= 70 ? 'Stable' : motionQuality >= 50 ? 'Moderate' : 'High Motion'}
                            </span>
                          </div>
                          <Progress 
                            value={motionQuality} 
                            className={cn(
                              "h-1.5",
                              motionQuality >= 70 ? "[&>div]:bg-green-500" : 
                              motionQuality >= 50 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
                            )}
                          />
                        </div>
                      </div>
                      
                      {/* Additional Metadata */}
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span>Light: {session.light_exposure_level}%</span>
                        <span>Activity: {session.activity_level}</span>
                        <span>Mood: {session.mood_score}/10</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics</span>
      </div>
    </div>
  );
}

export default SessionHistoryPanel;
