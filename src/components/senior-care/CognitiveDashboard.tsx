import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Smile, Frown, Meh, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNeuroPsychFormulae } from '@/hooks/ai-neuropsych/useNeuroPsychFormulae';
import { useVitalFusionCognitiveData } from '@/hooks/useVitalFusionCognitiveData';
import { useNeuroPsychAssessmentData } from '@/hooks/ai-neuropsych/useNeuroPsychAssessmentData';

export function CognitiveDashboard() {
  const { user } = useAuth();
  const { inputs, loading: assessmentLoading } = useNeuroPsychAssessmentData();
  const { cognitiveData, isLoading: vitalLoading } = useVitalFusionCognitiveData(user?.id);
  
  const neuroPsychScores = useNeuroPsychFormulae(inputs || {
    eeg: { theta: [0], alpha: [0], beta: [0] },
    ecg: { lf: 0, hf: 0, sdnn: 0 },
    speech: { negativeWords: 0, totalWords: 0, speechRate: 0 },
    facial: { deltaFau: [0], baselineFau: [0] },
    weights: { w1: 1, w2: 1, w3: 1, w4: 1 }
  });

  const [cognitiveScore, setCognitiveScore] = useState(78);
  const [emotionalState, setEmotionalState] = useState('positive');
  const [trendData, setTrendData] = useState([
    { week: 'Week 1', score: 75 },
    { week: 'Week 2', score: 76 },
    { week: 'Week 3', score: 77 },
    { week: 'Week 4', score: 78 },
  ]);

  useEffect(() => {
    if (cognitiveData) {
      setCognitiveScore(Math.round(cognitiveData.compositeIndices.cognitiveHealthIndex));
      const moodScore = cognitiveData.cognitive.mood;
      if (moodScore > 0.6) setEmotionalState('positive');
      else if (moodScore > 0.4) setEmotionalState('neutral');
      else setEmotionalState('negative');
    }
  }, [cognitiveData]);

  const domainScores = [
    { domain: 'Memory', score: 82, color: 'hsl(var(--chart-1))' },
    { domain: 'Attention', score: 75, color: 'hsl(var(--chart-2))' },
    { domain: 'Language', score: 80, color: 'hsl(var(--chart-3))' },
    { domain: 'Executive', score: 73, color: 'hsl(var(--chart-4))' },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getEmotionIcon = () => {
    switch (emotionalState) {
      case 'positive': return <Smile className="h-8 w-8 text-green-500" />;
      case 'neutral': return <Meh className="h-8 w-8 text-yellow-500" />;
      case 'negative': return <Frown className="h-8 w-8 text-red-500" />;
      default: return <Meh className="h-8 w-8 text-muted-foreground" />;
    }
  };

  const handleStartAssessment = () => {
    toast.info('Starting cognitive assessment...');
    // Navigate to AI Cognitive module
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="neuro-risk">Neuro Risk</TabsTrigger>
          <TabsTrigger value="vitals">Vitals</TabsTrigger>
          <TabsTrigger value="metabolic">Metabolic</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              Cognitive Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className={`text-4xl sm:text-5xl font-bold ${getScoreColor(cognitiveScore)}`}>
                {cognitiveScore.toFixed(2)}
              </div>
              <Progress value={cognitiveScore} className="h-2" />
              <p className="text-sm text-muted-foreground">Out of 100</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Emotional State</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              {getEmotionIcon()}
              <div>
                <p className="font-semibold capitalize">{emotionalState}</p>
                <p className="text-sm text-muted-foreground">Current mood</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk Assessment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant="outline" className="text-green-600 border-green-600">
                Low Risk
              </Badge>
              <p className="text-sm text-muted-foreground">
                No significant cognitive decline detected
              </p>
              <Button size="sm" variant="outline" onClick={handleStartAssessment}>
                Run Assessment
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Domain Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Cognitive Domain Scores</CardTitle>
          <CardDescription>Performance across different cognitive areas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainScores}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="domain" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>4-Week Cognitive Trend</CardTitle>
          <CardDescription>Track cognitive performance over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Continue daily mental exercises to maintain cognitive function</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Consider social activities to enhance emotional well-being</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Regular sleep schedule supports cognitive health</span>
              </li>
            </ul>
          </CardContent>
        </Card>
        </TabsContent>

        <TabsContent value="neuro-risk" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Neuropsychiatric Risk Assessment (NPRS)</CardTitle>
              <CardDescription>Real-time neuropsychiatric risk indices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 border rounded-lg">
                  <div className="text-xs sm:text-sm text-muted-foreground mb-1">Cognitive Load Index (CLI)</div>
                  <div className="text-xl sm:text-2xl font-bold">{neuroPsychScores.cli.toFixed(2)}</div>
                  <Progress value={neuroPsychScores.cli * 10} className="mt-2 h-2" />
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Emotional State Index (ESI)</div>
                  <div className="text-2xl font-bold">{neuroPsychScores.esi.toFixed(2)}</div>
                  <Progress value={neuroPsychScores.esi} className="mt-2" />
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Speech Sentiment (SSI)</div>
                  <div className="text-2xl font-bold">{neuroPsychScores.ssi.toFixed(2)}</div>
                  <Progress value={neuroPsychScores.ssi} className="mt-2" />
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Facial Micro-Expression (FMI)</div>
                  <div className="text-2xl font-bold">{neuroPsychScores.fmi.toFixed(2)}</div>
                  <Progress value={neuroPsychScores.fmi} className="mt-2" />
                </div>
                <div className="p-4 border rounded-lg col-span-full">
                  <div className="text-sm text-muted-foreground mb-1">Neuropsychiatric Risk Score (NPRS)</div>
                  <div className="text-3xl font-bold">{neuroPsychScores.nprs.toFixed(2)}</div>
                  <Progress value={neuroPsychScores.nprs} className="mt-2" />
                  <Badge className="mt-2" variant={neuroPsychScores.nprs > 50 ? 'destructive' : 'outline'}>
                    {neuroPsychScores.nprs > 50 ? 'Elevated Risk' : 'Normal Range'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vitals" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Vital Signs</CardTitle>
              <CardDescription>Real-time physiological measurements</CardDescription>
            </CardHeader>
            <CardContent>
              {cognitiveData ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Heart Rate</div>
                    <div className="text-xl sm:text-2xl font-bold">{cognitiveData.vitals.heartRate.toFixed(2)} bpm</div>
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Heart Rate Variability</div>
                    <div className="text-xl sm:text-2xl font-bold">{cognitiveData.vitals.hrv.toFixed(2)} ms</div>
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Blood Pressure</div>
                    <div className="text-xl sm:text-2xl font-bold">
                      {cognitiveData.vitals.bloodPressure.systolic.toFixed(2)}/{cognitiveData.vitals.bloodPressure.diastolic.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Cognitive Health Index</div>
                    <div className="text-xl sm:text-2xl font-bold">{cognitiveData.compositeIndices.cognitiveHealthIndex.toFixed(2)}</div>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No vital signs data available. Run an AcuVital One scan to see results.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metabolic" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Metabolic & Stress Indices</CardTitle>
              <CardDescription>Composite metabolic and stress recovery analysis</CardDescription>
            </CardHeader>
            <CardContent>
              {cognitiveData ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Stress Recovery Score</div>
                    <div className="text-xl sm:text-2xl font-bold">{cognitiveData.compositeIndices.stressRecoveryScore.toFixed(2)}</div>
                    <Progress value={cognitiveData.compositeIndices.stressRecoveryScore} className="mt-2 h-2" />
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Attention Level</div>
                    <div className="text-xl sm:text-2xl font-bold">{(cognitiveData.cognitive.attention * 100).toFixed(2)}%</div>
                    <Progress value={cognitiveData.cognitive.attention * 100} className="mt-2 h-2" />
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Fatigue Level</div>
                    <div className="text-xl sm:text-2xl font-bold">{(cognitiveData.cognitive.fatigue * 100).toFixed(2)}%</div>
                    <Progress value={cognitiveData.cognitive.fatigue * 100} className="mt-2 h-2" />
                  </div>
                  <div className="p-3 sm:p-4 border rounded-lg">
                    <div className="text-xs sm:text-sm text-muted-foreground mb-1">Alertness</div>
                    <div className="text-xl sm:text-2xl font-bold">{(cognitiveData.cognitive.alertness * 100).toFixed(2)}%</div>
                    <Progress value={cognitiveData.cognitive.alertness * 100} className="mt-2 h-2" />
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No metabolic data available. Run an AcuVital One scan to see results.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
