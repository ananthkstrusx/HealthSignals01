import React, { memo,  useEffect  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Activity, FileText, CheckCircle } from 'lucide-react';
import { useNeuropsychAssessments } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuditLogger } from '@/hooks/ai-neuropsych/useAuditLogger';
import { exportAssessmentToPDF } from '@/utils/pdfExport';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const NeuroPsychDashboard = () => {
  const { assessments, loading, getLatestAssessment, getAssessmentTrends } = useNeuropsychAssessments();
  const { logView, logExport } = useAuditLogger();

  const latestFacial = getLatestAssessment('facial');
  const latestSpeech = getLatestAssessment('speech');
  const latestEEG = getLatestAssessment('eeg');
  const latestMultimodal = getLatestAssessment('multimodal');

  const facialTrends = getAssessmentTrends('facial');
  const speechTrends = getAssessmentTrends('speech');
  const eegTrends = getAssessmentTrends('eeg');

  // Prepare chart data
  const moodTrendData = facialTrends.map((a, i) => ({
    session: `Session ${facialTrends.length - i}`,
    mood: a.mood_score || 0,
    date: new Date(a.assessment_date).toLocaleDateString()
  })).reverse();

  const cognitiveTrendData = eegTrends.map((a, i) => ({
    session: `Session ${eegTrends.length - i}`,
    cognitive: a.cognitive_load || 0,
    focus: a.focus_index || 0,
    date: new Date(a.assessment_date).toLocaleDateString()
  })).reverse();

  const handleExport = (assessment: any) => {
    if (assessment) {
      exportAssessmentToPDF(assessment);
      logExport(assessment.id, 'pdf');
    }
  };

  useEffect(() => {
    if (latestMultimodal) {
      logView(latestMultimodal.id);
    }
  }, [latestMultimodal?.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Activity className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Assessments
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assessments.length}</div>
            <p className="text-xs text-muted-foreground">
              All modalities combined
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Latest Mood Score
            </CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {latestFacial?.mood_score?.toFixed(1) || 'N/A'}
            </div>
            <Progress 
              value={latestFacial?.mood_score || 0} 
              className="mt-2" 
            />
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Cognitive Load
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {latestEEG?.cognitive_load?.toFixed(1) || 'N/A'}
            </div>
            <Progress 
              value={latestEEG?.cognitive_load || 0} 
              className="mt-2" 
            />
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Approved Reports
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {assessments.filter(a => a.clinician_approved).length}
            </div>
            <p className="text-xs text-muted-foreground">
              {assessments.length > 0 
                ? `${((assessments.filter(a => a.clinician_approved).length / assessments.length) * 100).toFixed(0)}% approval rate`
                : 'No data yet'
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Latest Assessment Summaries */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Latest Facial Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestFacial ? (
              <>
                <div className="flex justify-between text-sm">
                  <span>Date:</span>
                  <span>{new Date(latestFacial.assessment_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Mood Score:</span>
                  <Badge variant={latestFacial.mood_score! > 70 ? 'default' : 'destructive'}>
                    {latestFacial.mood_score?.toFixed(1)}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Status:</span>
                  <Badge variant={latestFacial.clinician_approved ? 'default' : 'secondary'}>
                    {latestFacial.status}
                  </Badge>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No facial assessments yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Latest Speech Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestSpeech ? (
              <>
                <div className="flex justify-between text-sm">
                  <span>Date:</span>
                  <span>{new Date(latestSpeech.assessment_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Anxiety:</span>
                  <Badge variant={latestSpeech.anxiety_score! < 30 ? 'default' : 'destructive'}>
                    {latestSpeech.anxiety_score?.toFixed(1)}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Status:</span>
                  <Badge variant={latestSpeech.clinician_approved ? 'default' : 'secondary'}>
                    {latestSpeech.status}
                  </Badge>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No speech assessments yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Latest EEG Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {latestEEG ? (
              <>
                <div className="flex justify-between text-sm">
                  <span>Date:</span>
                  <span>{new Date(latestEEG.assessment_date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Focus Index:</span>
                  <Badge variant={latestEEG.focus_index! > 70 ? 'default' : 'destructive'}>
                    {latestEEG.focus_index?.toFixed(1)}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Status:</span>
                  <Badge variant={latestEEG.clinician_approved ? 'default' : 'secondary'}>
                    {latestEEG.status}
                  </Badge>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No EEG assessments yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trend Visualizations */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mood Score Trends (Past 3 Sessions)</CardTitle>
            <CardDescription>Facial assessment mood tracking</CardDescription>
          </CardHeader>
          <CardContent>
            {moodTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={moodTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="session" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="mood" stroke="hsl(var(--primary))" name="Mood Score" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No trend data available yet
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cognitive Metrics (Past 3 Sessions)</CardTitle>
            <CardDescription>EEG-based cognitive tracking</CardDescription>
          </CardHeader>
          <CardContent>
            {cognitiveTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={cognitiveTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="session" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="cognitive" stroke="hsl(var(--primary))" name="Cognitive Load" />
                  <Line type="monotone" dataKey="focus" stroke="hsl(var(--accent))" name="Focus Index" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No trend data available yet
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* LLM Clinical Summary */}
      {latestMultimodal?.llm_clinical_summary && (
        <Card>
          <CardHeader>
            <CardTitle>Latest AI Clinical Summary</CardTitle>
            <CardDescription>
              Generated using {latestMultimodal.llm_models_used?.join(', ') || 'LLM orchestration'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap">{latestMultimodal.llm_clinical_summary}</p>
            </div>
            
            {latestMultimodal.llm_confidence && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">AI Confidence:</span>
                <Progress value={latestMultimodal.llm_confidence} className="flex-1" />
                <span className="text-sm">{latestMultimodal.llm_confidence.toFixed(0)}%</span>
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={() => handleExport(latestMultimodal)}>
                Export Report (PDF)
              </Button>
              {!latestMultimodal.clinician_approved && (
                <Badge variant="secondary">Pending Approval</Badge>
              )}
              {latestMultimodal.clinician_approved && (
                <Badge variant="default">✓ Approved</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Clinician Notes */}
      {latestMultimodal?.clinician_notes && (
        <Card>
          <CardHeader>
            <CardTitle>Clinician Notes</CardTitle>
            <CardDescription>
              {latestMultimodal.clinician_approved_at && 
                `Approved on ${new Date(latestMultimodal.clinician_approved_at).toLocaleString()}`
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm">{latestMultimodal.clinician_notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default NeuroPsychDashboard;
