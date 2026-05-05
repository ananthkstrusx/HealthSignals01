import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Activity, Heart, TrendingUp, Zap, Eye } from 'lucide-react';
import { useVitalFusionCognitiveData } from '@/hooks/useVitalFusionCognitiveData';
import { useAuth } from '@/contexts/AuthContext';

export const VitalFusionCognitivePanel: React.FC = () => {
  const { user } = useAuth();
  const { cognitiveData, isLoading, hasCognitiveData: hasData } = useVitalFusionCognitiveData(user?.id);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center gap-3">
            <Activity className="h-5 w-5 animate-pulse text-purple-600" />
            <p className="text-sm text-muted-foreground">Loading VitalFusion cognitive data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!hasData || !cognitiveData) {
    return (
      <Card className="border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            VitalFusion Facial & Cognitive Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Eye className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-sm text-muted-foreground mb-2">
              No VitalFusion data available
            </p>
            <p className="text-xs text-muted-foreground">
              Complete a VitalFusion AI scan to enable facial & cognitive analytics integration
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getCognitiveStatus = (value: number) => {
    if (value >= 75) return { label: 'Excellent', color: 'bg-green-600' };
    if (value >= 60) return { label: 'Good', color: 'bg-blue-600' };
    if (value >= 45) return { label: 'Moderate', color: 'bg-yellow-600' };
    return { label: 'Low', color: 'bg-orange-600' };
  };

  return (
    <div className="space-y-4">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              VitalFusion Facial & Cognitive Analytics
            </CardTitle>
            <Badge variant="outline" className="bg-white">
              <Zap className="h-3 w-3 mr-1" />
              Multi-Modal AI
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Facial video analysis integrated with SpectraSense biomarkers
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cognitive Metrics from Facial Analysis */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Eye className="h-4 w-4 text-purple-500" />
                  Facial-Derived Cognitive Markers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-muted-foreground">Attention Level</span>
                    <Badge className={getCognitiveStatus(cognitiveData.cognitive.attention).color}>
                      {getCognitiveStatus(cognitiveData.cognitive.attention).label}
                    </Badge>
                  </div>
                  <Progress value={cognitiveData.cognitive.attention} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {cognitiveData.cognitive.attention.toFixed(1)}% - Micro-expression & gaze tracking
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-muted-foreground">Fatigue Index</span>
                    <Badge className={getCognitiveStatus(100 - cognitiveData.cognitive.fatigue).color}>
                      {getCognitiveStatus(100 - cognitiveData.cognitive.fatigue).label}
                    </Badge>
                  </div>
                  <Progress value={100 - cognitiveData.cognitive.fatigue} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {cognitiveData.cognitive.fatigue.toFixed(1)}% - Blink rate & eye closure duration
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-muted-foreground">Mood Score</span>
                    <Badge className={getCognitiveStatus(cognitiveData.cognitive.mood).color}>
                      {getCognitiveStatus(cognitiveData.cognitive.mood).label}
                    </Badge>
                  </div>
                  <Progress value={cognitiveData.cognitive.mood} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {cognitiveData.cognitive.mood.toFixed(1)}% - Facial affect & micro-expression
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-muted-foreground">Alertness</span>
                    <Badge className={getCognitiveStatus(cognitiveData.cognitive.alertness).color}>
                      {getCognitiveStatus(cognitiveData.cognitive.alertness).label}
                    </Badge>
                  </div>
                  <Progress value={cognitiveData.cognitive.alertness} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {cognitiveData.cognitive.alertness.toFixed(1)}% - Facial muscle tension & posture
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Physiological Context */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500" />
                  Physiological Context
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                  <div>
                    <p className="text-sm font-medium">Heart Rate</p>
                    <p className="text-xs text-muted-foreground">ANS activity indicator</p>
                  </div>
                  <p className="text-xl font-bold">{cognitiveData.vitals.heartRate.toFixed(0)} bpm</p>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                  <div>
                    <p className="text-sm font-medium">HRV (SDNN)</p>
                    <p className="text-xs text-muted-foreground">Stress/recovery marker</p>
                  </div>
                  <p className="text-xl font-bold">{cognitiveData.vitals.hrv.toFixed(0)} ms</p>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                  <div>
                    <p className="text-sm font-medium">Blood Pressure</p>
                    <p className="text-xs text-muted-foreground">Cardiovascular health</p>
                  </div>
                  <p className="text-xl font-bold">
                    {cognitiveData.vitals.bloodPressure.systolic.toFixed(0)}/
                    {cognitiveData.vitals.bloodPressure.diastolic.toFixed(0)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Composite Indices */}
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                VitalFusion Composite Indices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Cognitive Health Index</span>
                    <span className="text-lg font-bold text-blue-600">
                      {cognitiveData.compositeIndices.cognitiveHealthIndex.toFixed(1)}
                    </span>
                  </div>
                  <Progress 
                    value={cognitiveData.compositeIndices.cognitiveHealthIndex} 
                    className="h-2 bg-blue-200" 
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Multi-modal cognitive performance score
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Stress Recovery Score</span>
                    <span className="text-lg font-bold text-purple-600">
                      {cognitiveData.compositeIndices.stressRecoveryScore.toFixed(1)}
                    </span>
                  </div>
                  <Progress 
                    value={cognitiveData.compositeIndices.stressRecoveryScore} 
                    className="h-2 bg-purple-200" 
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    HRV-based stress & recovery capacity
                  </p>
                </div>
              </div>

              <div className="mt-4 p-3 bg-white rounded-md border border-blue-200">
                <div className="flex items-center gap-2 text-sm">
                  <Activity className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">Overall Confidence:</span>
                  <span className="text-blue-600 font-bold">
                    {(cognitiveData.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Last updated: {new Date(cognitiveData.timestamp).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};
