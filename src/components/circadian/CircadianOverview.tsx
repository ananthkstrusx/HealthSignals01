import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Clock, Moon, Sun, Activity, TrendingUp, TrendingDown } from 'lucide-react';
import { CircadianSignatureVector, RhythmAlignmentScore, UserChronotype, CircadianRhythmSession } from '@/types/circadian';
import CircadianMetricsInterpretation from './CircadianMetricsInterpretation';
import CircadianRecommendations from './CircadianRecommendations';

interface CircadianOverviewProps {
  csvData: CircadianSignatureVector | null;
  raiScore: RhythmAlignmentScore | null;
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
}

const CircadianOverview: React.FC<CircadianOverviewProps> = ({
  csvData,
  raiScore,
  chronotype,
  sessions
}) => {
  const getRAIStatusColor = (score: number) => {
    const percentage = score * 100;
    if (percentage > 70) return 'bg-green-500 text-white';
    if (percentage >= 41) return 'bg-amber-500 text-white';
    return 'bg-red-500 text-white';
  };

  const getRAIStatusText = (score: number) => {
    const percentage = score * 100;
    if (percentage > 70) return 'Normal';
    if (percentage >= 41) return 'Amber';
    return 'Red';
  };

  const getChronotypeIcon = (type: string) => {
    switch (type) {
      case 'morning': return <Sun className="h-4 w-4" />;
      case 'evening': return <Moon className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getRecentTrend = () => {
    if (sessions.length < 2) return null;
    
    const recent = sessions.slice(0, 2);
    const trend = recent[0].mood_score - recent[1].mood_score;
    
    return {
      direction: trend > 0 ? 'up' : trend < 0 ? 'down' : 'stable',
      value: Math.abs(trend)
    };
  };

  const trend = getRecentTrend();

  return (
    <div className="space-y-6">
      {/* RAI Score Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Rhythm Alignment Index
          </CardTitle>
        </CardHeader>
        <CardContent>
          {raiScore ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {(raiScore.rai_score * 100).toFixed(1)}%
                </span>
                <Badge className={getRAIStatusColor(raiScore.rai_score)}>
                  {getRAIStatusText(raiScore.rai_score)}
                </Badge>
              </div>
              <Progress value={raiScore.rai_score * 100} className="h-2" />
              <div className="text-sm text-gray-600">
                Confidence: {(raiScore.confidence_score * 100).toFixed(1)}%
              </div>
              {raiScore.rai_drift > 0.3 && (
                <div className="flex items-center gap-1 text-orange-600 text-sm">
                  <TrendingDown className="h-3 w-3" />
                  High drift detected
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              No RAI data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Chronotype Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-purple-600" />
            Chronotype
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chronotype ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {getChronotypeIcon(chronotype.chronotype_class)}
                <span className="font-semibold capitalize">
                  {chronotype.chronotype_class}
                </span>
              </div>
              <Progress value={chronotype.confidence_score * 100} className="h-2" />
              <div className="text-sm text-gray-600">
                Confidence: {(chronotype.confidence_score * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500">
                Last assessed: {new Date(chronotype.last_assessment_date).toLocaleDateString()}
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              Chronotype not yet determined
            </div>
          )}
        </CardContent>
      </Card>

      {/* Session Summary Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-green-600" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Sessions (7 days)</span>
              <span className="text-lg font-bold">{sessions.length}</span>
            </div>
            
            {sessions.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Avg Mood Score</span>
                  <span className="text-sm">
                    {(sessions.reduce((sum, s) => sum + (s.mood_score || 5), 0) / sessions.length).toFixed(1)}/10
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Last Session</span>
                  <span className="text-sm text-gray-600">
                    {new Date(sessions[0]?.session_timestamp).toLocaleDateString()}
                  </span>
                </div>
                
                {trend && (
                  <div className="flex items-center gap-1 text-sm">
                    {trend.direction === 'up' ? (
                      <TrendingUp className="h-3 w-3 text-green-600" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-red-600" />
                    )}
                    <span className={trend.direction === 'up' ? 'text-green-600' : 'text-red-600'}>
                      {trend.direction === 'up' ? 'Improving' : 'Declining'} trend
                    </span>
                  </div>
                )}
              </>
            )}
            
            {sessions.length === 0 && (
              <div className="text-center py-4 text-gray-500">
                No recent sessions
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* CSV Metrics Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Circadian Signature Vector
          </CardTitle>
        </CardHeader>
        <CardContent>
          {csvData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-sm font-medium text-blue-700">HRV Phase Drift</div>
                <div className="text-2xl font-bold text-blue-800">
                  {(csvData.hrv_phase_drift * 100).toFixed(1)}%
                </div>
              </div>
              
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-sm font-medium text-green-700">Pulse Amplitude Variability</div>
                <div className="text-2xl font-bold text-green-800">
                  {(csvData.pulse_amplitude_variability * 100).toFixed(1)}%
                </div>
              </div>
              
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="text-sm font-medium text-purple-700">Time-of-Day Entropy</div>
                <div className="text-2xl font-bold text-purple-800">
                  {(csvData.time_of_day_entropy * 100).toFixed(1)}%
                </div>
              </div>
              
              <div className="bg-orange-50 rounded-lg p-4">
                <div className="text-sm font-medium text-orange-700">Data Quality</div>
                <div className="text-2xl font-bold text-orange-800">
                  {csvData.data_sufficiency_flags?.face_tracking_confidence 
                    ? (csvData.data_sufficiency_flags.face_tracking_confidence * 100).toFixed(1)
                    : 'N/A'}%
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No CSV data available. Complete a biomarker scan to generate your circadian signature.
            </div>
          )}
        </CardContent>
      </Card>

      {/* New Interpretation Section */}
      <CircadianMetricsInterpretation 
        csvData={csvData}
        raiScore={raiScore}
      />

      {/* New Recommendations Section */}
      <CircadianRecommendations 
        csvData={csvData}
        raiScore={raiScore}
        chronotype={chronotype}
      />
    </div>
  );
};

export default CircadianOverview;
