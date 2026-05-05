
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Activity, CheckCircle, AlertCircle } from 'lucide-react';
import { CircadianRhythmSession } from '@/types/circadian';

interface CircadianSessionManagerProps {
  sessions: CircadianRhythmSession[];
}

const CircadianSessionManager: React.FC<CircadianSessionManagerProps> = ({ sessions }) => {
  const getSessionTypeIcon = (type: string) => {
    switch (type) {
      case 'morning': return '🌅';
      case 'evening': return '🌙';
      case 'midday': return '☀️';
      default: return '⏰';
    }
  };

  const getProcessingStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getProcessingStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'pending': return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'failed': return <AlertCircle className="h-4 w-4 text-red-600" />;
      default: return <Activity className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Circadian Rhythm Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sessions.length > 0 ? (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div key={session.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getSessionTypeIcon(session.session_type)}</span>
                      <div>
                        <div className="font-medium capitalize">{session.session_type} Session</div>
                        <div className="text-sm text-gray-600">
                          {new Date(session.session_timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getProcessingStatusIcon(session.processing_status)}
                      <Badge className={getProcessingStatusColor(session.processing_status)}>
                        {session.processing_status}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Face Tracking:</span> {(session.face_tracking_confidence * 100).toFixed(1)}%
                    </div>
                    <div>
                      <span className="font-medium">Motion Artifacts:</span> {(session.motion_artifacts_score * 100).toFixed(1)}%
                    </div>
                    <div>
                      <span className="font-medium">Light Exposure:</span> {session.light_exposure_level}%
                    </div>
                    <div>
                      <span className="font-medium">Mood Score:</span> {session.mood_score}/10
                    </div>
                  </div>
                  
                  {session.rppg_data && Object.keys(session.rppg_data).length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <div className="text-sm font-medium mb-2">SpectraSense Data:</div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                        {Object.entries(session.rppg_data).map(([key, value]) => (
                          <div key={key} className="bg-gray-100 px-2 py-1 rounded">
                            <span className="font-medium">{key}:</span> {value}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium mb-2">No Sessions Yet</h3>
              <p className="text-sm">
                Complete a biomarker scan to generate your first circadian rhythm session.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CircadianSessionManager;
