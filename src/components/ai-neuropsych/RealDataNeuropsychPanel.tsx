
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Brain, Users, Plus } from 'lucide-react';

interface NeuropsychAssessment {
  id: string;
  assessment_type: string;
  overall_score: number;
  memory_score: number;
  attention_score: number;
  language_score: number;
  reasoning_score: number;
  confidence_level: number;
  created_at: string;
  ai_model: string;
  cognitive_profile: string;
}

interface NeuropsychSummary {
  id: string;
  patient_id: string;
  age: number;
  gender: string;
  diagnosis: string;
  cli: number;
  ssi: number;
  esi: number;
  fmi: number;
  nprs: number;
  created_at: string;
}

const RealDataNeuropsychPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState<NeuropsychAssessment[]>([]);
  const [summaries, setSummaries] = useState<NeuropsychSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRealNeuropsychData();
    }
  }, [user?.id]);

  const fetchRealNeuropsychData = async () => {
    if (!user?.id) return;

    try {
      // Fetch cognitive assessments
      const { data: assessmentsData, error: assessmentsError } = await supabase
        .from('ai_cognitive_assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (assessmentsError) throw assessmentsError;

      // Fetch neuropsychiatry summaries
      const { data: summariesData, error: summariesError } = await supabase
        .from('ai_neuropsychiatry_summaries')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (summariesError) console.error('Summaries fetch error:', summariesError);

      // Map new schema to old interface for compatibility
      const mappedAssessments = (assessmentsData || []).map(a => ({
        ...a,
        assessment_type: 'cognitive' as const,
        overall_score: a.cas_plus_plus || 0,
        memory_score: (a.domain_scores as any)?.memory || 0,
        attention_score: (a.domain_scores as any)?.attention || 0,
        language_score: (a.domain_scores as any)?.language || 0,
        reasoning_score: (a.domain_scores as any)?.executive_function || 0,
        visuospatial_score: (a.domain_scores as any)?.visuospatial || 0,
        executive_score: (a.domain_scores as any)?.processing_speed || 0,
        recommendations: [],
        confidence_level: a.confidence_score || 0,
        ai_model: 'CAS++',
        cognitive_profile: JSON.stringify(a.domain_scores || {})
      }));
      setAssessments(mappedAssessments);
      setSummaries(summariesData || []);
    } catch (error) {
      console.error('Error fetching neuropsych data:', error);
      toast({
        title: "Error",
        description: "Failed to load neuropsychiatry data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Neuro Psychiatry - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (assessments.length === 0 && summaries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Neuro Psychiatry - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Real Data Available</h3>
            <p className="text-gray-600 mb-4">
              No neuropsychiatric assessments have been performed yet. Complete assessments to generate real data.
            </p>
            <Button onClick={() => navigate('/ai/neuro-psychiatry')}>
              <Plus className="h-4 w-4 mr-2" />
              Complete Assessments
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Neuro Psychiatry - Real Data Only
            </div>
            <div className="flex gap-2">
              <Badge variant="default" className="bg-purple-100 text-purple-800">
                {assessments.length} Assessments
              </Badge>
              <Badge variant="default" className="bg-blue-100 text-blue-800">
                {summaries.length} Summaries
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
      </Card>

      {assessments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              Real Cognitive Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {assessments.map((assessment) => (
                <div key={assessment.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium">{assessment.assessment_type}</h4>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{assessment.ai_model}</Badge>
                      <Badge variant="secondary">
                        {assessment.confidence_level}% Confidence
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                    <div className="bg-purple-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-purple-700">Overall</div>
                      <div className="text-xl font-bold text-purple-800">
                        {assessment.overall_score}/100
                      </div>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-blue-700">Memory</div>
                      <div className="text-xl font-bold text-blue-800">
                        {assessment.memory_score}/100
                      </div>
                    </div>
                    <div className="bg-green-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-green-700">Attention</div>
                      <div className="text-xl font-bold text-green-800">
                        {assessment.attention_score}/100
                      </div>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-yellow-700">Language</div>
                      <div className="text-xl font-bold text-yellow-800">
                        {assessment.language_score || 'N/A'}
                      </div>
                    </div>
                    <div className="bg-red-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-red-700">Reasoning</div>
                      <div className="text-xl font-bold text-red-800">
                        {assessment.reasoning_score || 'N/A'}
                      </div>
                    </div>
                  </div>
                  
                  {assessment.cognitive_profile && (
                    <div className="bg-gray-50 rounded-lg p-3 mb-3">
                      <div className="text-sm font-medium text-gray-700">Cognitive Profile</div>
                      <div className="text-sm text-gray-800">{assessment.cognitive_profile}</div>
                    </div>
                  )}
                  
                  <div className="text-xs text-gray-500">
                    Assessed on {new Date(assessment.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {summaries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Real Neuropsychiatry Summaries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summaries.map((summary) => (
                <div key={summary.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium">Patient Summary</h4>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{summary.gender}, Age {summary.age}</Badge>
                      {summary.diagnosis && (
                        <Badge variant="secondary">{summary.diagnosis}</Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="bg-indigo-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-indigo-700">CLI</div>
                      <div className="text-xl font-bold text-indigo-800">
                        {summary.cli?.toFixed(1) || 'N/A'}
                      </div>
                    </div>
                    <div className="bg-cyan-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-cyan-700">SSI</div>
                      <div className="text-xl font-bold text-cyan-800">
                        {summary.ssi?.toFixed(1) || 'N/A'}
                      </div>
                    </div>
                    <div className="bg-teal-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-teal-700">ESI</div>
                      <div className="text-xl font-bold text-teal-800">
                        {summary.esi?.toFixed(1) || 'N/A'}
                      </div>
                    </div>
                    <div className="bg-lime-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-lime-700">FMI</div>
                      <div className="text-xl font-bold text-lime-800">
                        {summary.fmi?.toFixed(1) || 'N/A'}
                      </div>
                    </div>
                    <div className="bg-amber-50 rounded-lg p-3">
                      <div className="text-sm font-medium text-amber-700">NPRS</div>
                      <div className="text-xl font-bold text-amber-800">
                        {summary.nprs?.toFixed(1) || 'N/A'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-gray-500 mt-3">
                    Created on {new Date(summary.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RealDataNeuropsychPanel;
