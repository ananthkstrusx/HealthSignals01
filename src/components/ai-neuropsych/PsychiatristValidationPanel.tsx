
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  UserCheck, 
  Brain, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  MessageSquare,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

interface AIAssessment {
  id: string;
  user_id: string;
  assessment_data: any;
  ai_risk_level: string;
  ai_confidence: number;
  created_at: string;
  validation_status: string;
  psychiatrist_review?: any;
  validation_notes?: string;
  flagged_corrections?: any;
}

interface ValidationFeedback {
  assessment_id: string;
  psychiatrist_id: string;
  corrected_risk_level: string;
  validation_notes: string;
  agreement_level: number;
  flagged_issues: string[];
  model_improvements: any;
}

const PsychiatristValidationPanel: React.FC = () => {
  const { user } = useAuth();
  const [assessments, setAssessments] = useState<AIAssessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<AIAssessment | null>(null);
  const [isSubmittingValidation, setIsSubmittingValidation] = useState(false);
  const [validationData, setValidationData] = useState<Partial<ValidationFeedback>>({});
  const [retrainingStatus, setRetrainingStatus] = useState<'idle' | 'processing' | 'complete'>('idle');

  useEffect(() => {
    if (user) {
      loadPendingAssessments();
    }
  }, [user]);

  const loadPendingAssessments = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_pending_validations',
          psychiatrist_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading pending assessments:', error);
        return;
      }

      if (data) {
        setAssessments(data);
      }
    } catch (error) {
      console.error('Error in loadPendingAssessments:', error);
    }
  };

  const submitValidation = async () => {
    if (!selectedAssessment || !user) return;

    setIsSubmittingValidation(true);
    try {
      const feedback: ValidationFeedback = {
        assessment_id: selectedAssessment.id,
        psychiatrist_id: user.id,
        corrected_risk_level: validationData.corrected_risk_level || selectedAssessment.ai_risk_level,
        validation_notes: validationData.validation_notes || '',
        agreement_level: validationData.agreement_level || 0,
        flagged_issues: validationData.flagged_issues || [],
        model_improvements: validationData.model_improvements || {}
      };

      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'submit_psychiatrist_validation',
          validation_feedback: feedback
        }
      });

      if (error) {
        console.error('Error submitting validation:', error);
        return;
      }

      console.log('Validation submitted successfully:', data);
      await loadPendingAssessments();
      setSelectedAssessment(null);
      setValidationData({});
    } catch (error) {
      console.error('Error in submitValidation:', error);
    } finally {
      setIsSubmittingValidation(false);
    }
  };

  const triggerModelRetraining = async () => {
    setRetrainingStatus('processing');
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'trigger_model_retraining',
          psychiatrist_id: user?.id
        }
      });

      if (error) {
        console.error('Error triggering retraining:', error);
        return;
      }

      console.log('Model retraining triggered:', data);
      setRetrainingStatus('complete');
      setTimeout(() => setRetrainingStatus('idle'), 3000);
    } catch (error) {
      console.error('Error in triggerModelRetraining:', error);
      setRetrainingStatus('idle');
    }
  };

  const getRiskBadgeColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getValidationStatusIcon = (status: string) => {
    switch (status) {
      case 'validated': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'flagged': return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-600" />;
      default: return <MessageSquare className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Psychiatrist-in-the-Loop Validation
          </CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              AI Assessment Review
            </Badge>
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              PyTorch ML Enhancement
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Model Retraining
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-600">
              Review AI assessments, provide corrections, and help improve the model
            </p>
            <Button 
              onClick={triggerModelRetraining}
              disabled={retrainingStatus === 'processing'}
              className="flex items-center gap-2"
            >
              {retrainingStatus === 'processing' ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Retraining...
                </>
              ) : retrainingStatus === 'complete' ? (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Retrained
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Trigger Retraining
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="pending">Pending Reviews</TabsTrigger>
          <TabsTrigger value="validation">Validation Interface</TabsTrigger>
          <TabsTrigger value="analytics">Validation Analytics</TabsTrigger>
          <TabsTrigger value="retraining">Model Retraining</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {assessments.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Reviews</h3>
                <p className="text-gray-600">
                  All AI assessments have been reviewed. New assessments will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {assessments.map((assessment) => (
                <Card 
                  key={assessment.id} 
                  className={`cursor-pointer transition-colors ${
                    selectedAssessment?.id === assessment.id ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() => setSelectedAssessment(assessment)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-medium">Assessment #{assessment.id.slice(-8)}</h4>
                        <p className="text-sm text-gray-600">
                          {new Date(assessment.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getRiskBadgeColor(assessment.ai_risk_level)}>
                          {assessment.ai_risk_level}
                        </Badge>
                        {getValidationStatusIcon(assessment.validation_status)}
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>AI Confidence:</span>
                        <span className="text-gray-600">{Math.round(assessment.ai_confidence * 100)}%</span>
                      </div>
                      <Progress value={assessment.ai_confidence * 100} className="h-2" />
                    </div>

                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Brain className="h-3 w-3" />
                        Status: {assessment.validation_status}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="validation">
          {selectedAssessment ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Review Assessment #{selectedAssessment.id.slice(-8)}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium mb-3">AI Assessment</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Risk Level:</span>
                        <Badge className={getRiskBadgeColor(selectedAssessment.ai_risk_level)}>
                          {selectedAssessment.ai_risk_level}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Confidence:</span>
                        <span>{Math.round(selectedAssessment.ai_confidence * 100)}%</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Your Validation</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium">Corrected Risk Level:</label>
                        <select 
                          className="w-full p-2 border rounded mt-1"
                          value={validationData.corrected_risk_level || selectedAssessment.ai_risk_level}
                          onChange={(e) => setValidationData({
                            ...validationData,
                            corrected_risk_level: e.target.value
                          })}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium">Agreement Level (0-10):</label>
                        <input 
                          type="range"
                          min="0"
                          max="10"
                          className="w-full mt-1"
                          value={validationData.agreement_level || 5}
                          onChange={(e) => setValidationData({
                            ...validationData,
                            agreement_level: parseInt(e.target.value)
                          })}
                        />
                        <div className="text-center text-sm text-gray-600">
                          {validationData.agreement_level || 5}/10
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium">Validation Notes:</label>
                        <textarea 
                          className="w-full p-2 border rounded mt-1"
                          rows={3}
                          placeholder="Provide feedback on the AI assessment..."
                          value={validationData.validation_notes || ''}
                          onChange={(e) => setValidationData({
                            ...validationData,
                            validation_notes: e.target.value
                          })}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setSelectedAssessment(null)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={submitValidation}
                    disabled={isSubmittingValidation}
                    className="flex items-center gap-2"
                  >
                    {isSubmittingValidation ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Submit Validation
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select an Assessment</h3>
                <p className="text-gray-600">
                  Choose an assessment from the pending reviews to start validation.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Validation Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">87%</div>
                  <div className="text-sm text-gray-600">AI Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">152</div>
                  <div className="text-sm text-gray-600">Validated Cases</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">23</div>
                  <div className="text-sm text-gray-600">Model Improvements</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="retraining">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                Model Retraining Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>PyTorch Enhanced Training:</strong> The model uses validated feedback 
                    to continuously improve prediction accuracy and reduce false positives.
                  </p>
                </div>
                <div className="text-center py-8">
                  <div className="text-lg font-medium mb-2">
                    {retrainingStatus === 'idle' && 'Ready for Retraining'}
                    {retrainingStatus === 'processing' && 'Retraining in Progress'}
                    {retrainingStatus === 'complete' && 'Retraining Complete'}
                  </div>
                  <p className="text-gray-600 text-sm">
                    Use psychiatrist feedback to enhance model performance
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Information Panel */}
      <Card className="bg-purple-50 border-purple-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <UserCheck className="h-5 w-5 text-purple-600 mt-0.5" />
            <div className="text-sm text-purple-800">
              <p className="font-medium mb-1">Psychiatrist-in-the-Loop Validation</p>
              <p>
                This system enables psychiatrists to review AI assessments, provide corrections, 
                and flag improvements. The feedback is used to retrain PyTorch models periodically, 
                ensuring continuous improvement in assessment accuracy and clinical relevance.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PsychiatristValidationPanel;
