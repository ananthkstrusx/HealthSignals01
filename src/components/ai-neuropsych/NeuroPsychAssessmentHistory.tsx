import React, { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { History, Download, Eye, Calendar, Filter } from 'lucide-react';
import { useNeuropsychAssessments } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { exportAssessmentToPDF } from '@/utils/pdfExport';
import { useAuditLogger } from '@/hooks/ai-neuropsych/useAuditLogger';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';

const NeuroPsychAssessmentHistory = () => {
  const { assessments, loading } = useNeuropsychAssessments();
  const { logView, logExport } = useAuditLogger();
  const [filterType, setFilterType] = useState<'all' | 'facial' | 'speech' | 'eeg' | 'multimodal'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'analyzed' | 'approved' | 'archived'>('all');

  const filteredAssessments = assessments.filter(a => {
    const typeMatch = filterType === 'all' || a.assessment_type === filterType;
    const statusMatch = filterStatus === 'all' || a.status === filterStatus;
    return typeMatch && statusMatch;
  });

  const handleView = (id: string) => {
    logView(id);
  };

  const handleExport = (assessment: any) => {
    exportAssessmentToPDF(assessment);
    logExport(assessment.id, 'pdf');
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'facial': return 'bg-primary/10 text-primary';
      case 'speech': return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'eeg': return 'bg-purple-500/10 text-purple-700 dark:text-purple-400';
      case 'multimodal': return 'bg-orange-500/10 text-orange-700 dark:text-orange-400';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'analyzed': return 'outline';
      case 'approved': return 'default';
      case 'archived': return 'destructive';
      default: return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <History className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-6 w-6" />
            Assessment History
          </CardTitle>
          <CardDescription>
            Chronological record of all neuropsychiatric assessments with AI analysis and clinician notes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={filterType} onValueChange={(v: any) => setFilterType(v)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="facial">Facial</SelectItem>
                  <SelectItem value="speech">Speech</SelectItem>
                  <SelectItem value="eeg">EEG</SelectItem>
                  <SelectItem value="multimodal">Multimodal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Select value={filterStatus} onValueChange={(v: any) => setFilterStatus(v)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="analyzed">Analyzed</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>

            <div className="text-sm text-muted-foreground flex items-center">
              Total: {filteredAssessments.length} assessment{filteredAssessments.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* Assessment Timeline */}
          {filteredAssessments.length === 0 ? (
            <div className="text-center py-12">
              <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No assessments found matching the filters</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAssessments.map((assessment) => (
                <Card key={assessment.id} className="hover:border-primary transition-colors">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="font-semibold">
                            {new Date(assessment.assessment_date).toLocaleString()}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            ID: {assessment.id.substring(0, 8)}...
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={getTypeColor(assessment.assessment_type)}>
                          {assessment.assessment_type.toUpperCase()}
                        </Badge>
                        <Badge variant={getStatusColor(assessment.status)}>
                          {assessment.status}
                        </Badge>
                      </div>
                    </div>

                    {/* Scores Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                      {assessment.mood_score !== null && assessment.mood_score !== undefined && (
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="text-xs text-muted-foreground">Mood</div>
                          <div className="text-lg font-bold">{assessment.mood_score.toFixed(1)}</div>
                        </div>
                      )}
                      {assessment.cognitive_load !== null && assessment.cognitive_load !== undefined && (
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="text-xs text-muted-foreground">Cognitive</div>
                          <div className="text-lg font-bold">{assessment.cognitive_load.toFixed(1)}</div>
                        </div>
                      )}
                      {assessment.focus_index !== null && assessment.focus_index !== undefined && (
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="text-xs text-muted-foreground">Focus</div>
                          <div className="text-lg font-bold">{assessment.focus_index.toFixed(1)}</div>
                        </div>
                      )}
                      {assessment.anxiety_score !== null && assessment.anxiety_score !== undefined && (
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="text-xs text-muted-foreground">Anxiety</div>
                          <div className="text-lg font-bold">{assessment.anxiety_score.toFixed(1)}</div>
                        </div>
                      )}
                      {assessment.depression_score !== null && assessment.depression_score !== undefined && (
                        <div className="bg-muted/50 p-2 rounded">
                          <div className="text-xs text-muted-foreground">Depression</div>
                          <div className="text-lg font-bold">{assessment.depression_score.toFixed(1)}</div>
                        </div>
                      )}
                    </div>

                    {/* LLM Summary */}
                    {assessment.llm_clinical_summary && (
                      <div className="mb-4 p-3 bg-muted/30 rounded-md">
                        <div className="text-sm font-semibold mb-1">AI Clinical Summary:</div>
                        <p className="text-sm line-clamp-3">{assessment.llm_clinical_summary}</p>
                      </div>
                    )}

                    {/* Clinician Notes */}
                    {assessment.clinician_notes && (
                      <div className="mb-4 p-3 bg-primary/5 rounded-md border border-primary/20">
                        <div className="text-sm font-semibold mb-1 text-primary">Clinician Notes:</div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{assessment.clinician_notes}</p>
                      </div>
                    )}

                    {/* Approval Status */}
                    {assessment.clinician_approved && (
                      <div className="mb-4 flex items-center gap-2 text-sm text-green-700">
                        <div className="h-2 w-2 rounded-full bg-green-500"></div>
                        Approved on {new Date(assessment.clinician_approved_at!).toLocaleDateString()}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleView(assessment.id)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleExport(assessment)}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Export PDF
                      </Button>
                      {assessment.speech_audio_url && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.open(assessment.speech_audio_url, '_blank')}
                        >
                          🎤 Play Recording
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{assessments.length}</div>
            <p className="text-xs text-muted-foreground">Total Assessments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {assessments.filter(a => a.assessment_type === 'speech').length}
            </div>
            <p className="text-xs text-muted-foreground">Speech Assessments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {assessments.filter(a => a.clinician_approved).length}
            </div>
            <p className="text-xs text-muted-foreground">Approved Reports</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {assessments.filter(a => a.status === 'pending').length}
            </div>
            <p className="text-xs text-muted-foreground">Pending Review</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NeuroPsychAssessmentHistory;
