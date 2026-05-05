
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Play, Pause, Database, Settings, Target, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useSkinGPTLLMFinetuning } from '@/hooks/useSkinGPTLLMFinetuning';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';

export const SkinGPTLLMFineTuningTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess, loading: accessLoading } = useMLAccess();
  const {
    sessions,
    trainingData,
    inferenceResults,
    loading,
    createSession,
    updateSession,
    startTraining,
    runSkinGPTInference,
    fetchTrainingData,
    refreshSessions,
    refreshInferenceResults,
  } = useSkinGPTLLMFinetuning();

  const [activeTab, setActiveTab] = useState('sessions');
  const [newSessionName, setNewSessionName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Check access control using server-validated roles
  if (accessLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasMLAccess) {
    return (
      <div className="space-y-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-8 text-center">
            <Lock className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-900 mb-2">Access Restricted</h3>
            <p className="text-red-700">
              SkinGPT LLM Interpretation is restricted to authorized super users only.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleCreateSession = async () => {
    if (!newSessionName.trim()) {
      toast({
        title: 'Error',
        description: 'Please provide a session name',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    
    const sessionData = {
      session_name: newSessionName,
      model_name: 'SkinGPT-v1',
      model_type: 'dermatology_llm',
      training_config: {
        culturally_diverse_training: true,
        melanin_sensitivity_enabled: true,
        gracelink_narrative_generation: true,
        compliance_integration: true,
        kin_engagement_optimization: true,
        fitzpatrick_calibration: true,
        multilingual_support: ['English', 'Tamil', 'Hindi', 'Spanish', 'Mandarin', 'Arabic'],
        triage_urgency_classification: true,
        population_health_insights: true,
        explainability_enhanced: true
      },
      dataset_size: 0,
      total_epochs: 20,
      current_epoch: 0,
      training_status: 'initializing',
      training_progress: 0,
      learning_rate: 0.0001,
      batch_size: 8,
      metrics_history: [],
      model_artifacts: {},
      deployment_config: {
        hipaa_compliant: true,
        india_pdpa_compliant: true,
        sea_pdpa_compliant: true,
        aws_deployment: true,
        consent_traceability: true,
        anonymization_ready: true
      }
    };

    try {
      await createSession(sessionData);
      setNewSessionName('');
      toast({
        title: 'Success',
        description: 'SkinGPT LLM interpretation session created successfully',
      });
    } catch (error) {
      console.error('Error creating session:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleStartTraining = async (sessionId: string) => {
    try {
      await startTraining(sessionId);
      await refreshSessions();
    } catch (error) {
      console.error('Error starting training:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Brain className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-600">Loading SkinGPT LLM Interpretation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            SkinGPT LLM Interpretation
            <Badge variant="outline" className="text-purple-700">
              Forecura AI Dermatology
            </Badge>
          </CardTitle>
          <p className="text-sm text-purple-700">
            Modular SkinGPT flow with culturally adaptive, kin-sensitive summaries and compliance integration
          </p>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Training Sessions
          </TabsTrigger>
          <TabsTrigger value="inference" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Inference Results
          </TabsTrigger>
          <TabsTrigger value="gracelink" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            GraceLink Narratives
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Compliance & Governance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create New Training Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="session-name">Session Name</Label>
                  <Input
                    id="session-name"
                    value={newSessionName}
                    onChange={(e) => setNewSessionName(e.target.value)}
                    placeholder="e.g., Cultural Diversity Enhancement v2"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={handleCreateSession}
                    disabled={isCreating}
                    className="w-full"
                  >
                    {isCreating ? 'Creating...' : 'Create Session'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4">
            {sessions.map((session) => (
              <Card key={session.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{session.session_name}</CardTitle>
                      <p className="text-sm text-gray-600">
                        Model: {session.model_name} | Status: {session.training_status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant={session.training_status === 'completed' ? 'default' : 'secondary'}>
                        {session.training_status}
                      </Badge>
                      {session.training_status === 'initializing' && (
                        <Button
                          size="sm"
                          onClick={() => handleStartTraining(session.id!)}
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Start Training
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{Math.round(session.training_progress)}%</span>
                    </div>
                    <Progress value={session.training_progress} className="w-full" />
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Epochs:</span> {session.current_epoch}/{session.total_epochs}
                      </div>
                      <div>
                        <span className="font-medium">Dataset Size:</span> {session.dataset_size}
                      </div>
                      <div>
                        <span className="font-medium">Learning Rate:</span> {session.learning_rate}
                      </div>
                    </div>

                    {session.training_loss && (
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Training Loss:</span> {session.training_loss.toFixed(4)}
                        </div>
                        <div>
                          <span className="font-medium">Validation Loss:</span> {session.validation_loss?.toFixed(4) || 'N/A'}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="inference" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>SkinGPT Inference Results</CardTitle>
              <p className="text-sm text-gray-600">
                Recent inference results with differential diagnosis and cultural adaptation
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {inferenceResults.map((result) => (
                  <Card key={result.id} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-medium">Analysis ID: {result.id}</h4>
                          <p className="text-sm text-gray-600">
                            Model: {result.model_version} | Confidence: {result.confidence_score?.toFixed(1)}%
                          </p>
                        </div>
                        <Badge variant="outline">
                          {result.differential_diagnosis.length} Diagnoses
                        </Badge>
                      </div>
                      
                      {result.gracelink_narrative && (
                        <div className="mb-3">
                          <h5 className="font-medium text-sm mb-1">GraceLink Narrative:</h5>
                          <p className="text-sm bg-blue-50 p-2 rounded">{result.gracelink_narrative}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Segmentation:</span> {result.segmentation_results.status || 'Completed'}
                        </div>
                        <div>
                          <span className="font-medium">Cultural Adaptation:</span> {result.cultural_adaptation.language || 'English'}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gracelink" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>GraceLink Narrative Composer</CardTitle>
              <p className="text-sm text-gray-600">
                Culturally adaptive, kin-sensitive clinical summaries with triage urgency classification
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Supported Languages</h4>
                    <div className="flex flex-wrap gap-2">
                      {['English', 'Tamil', 'Hindi', 'Spanish', 'Mandarin', 'Arabic'].map((lang) => (
                        <Badge key={lang} variant="secondary">{lang}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Cultural Adaptations</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">Faith-based care</Badge>
                      <Badge variant="outline">Gender-specific clinician</Badge>
                      <Badge variant="outline">Privacy modes</Badge>
                      <Badge variant="outline">Kin engagement</Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium">Triage Urgency Classification</h4>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 bg-red-50 rounded border-l-4 border-red-500">
                      <div className="font-medium text-red-900">Urgent</div>
                      <div className="text-sm text-red-700">Within 24 hours</div>
                    </div>
                    <div className="p-3 bg-yellow-50 rounded border-l-4 border-yellow-500">
                      <div className="font-medium text-yellow-900">Moderate</div>
                      <div className="text-sm text-yellow-700">Within 72 hours</div>
                    </div>
                    <div className="p-3 bg-green-50 rounded border-l-4 border-green-500">
                      <div className="font-medium text-green-900">Routine</div>
                      <div className="text-sm text-green-700">Within 2 weeks</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Compliance & Governance Layer</CardTitle>
              <p className="text-sm text-gray-600">
                HIPAA + India PDPA + SEA PDPA compliant with consent traceability
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Compliance Standards</h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm">HIPAA Compliant</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm">India PDPA Compliant</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm">SEA PDPA Compliant</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm">AWS Secure Storage</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Data Governance</h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Consent Traceability</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Anonymization Ready</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Audit Trail</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Global Health Atlas</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium">Insights Dashboard Features</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-purple-50 rounded">
                      <h5 className="font-medium text-purple-900">Lesion Evolution Tracking</h5>
                      <p className="text-sm text-purple-700">Time series overlay for lesion progression</p>
                    </div>
                    <div className="p-3 bg-indigo-50 rounded">
                      <h5 className="font-medium text-indigo-900">Population Trends</h5>
                      <p className="text-sm text-indigo-700">Urban vs rural derm triage ratios</p>
                    </div>
                    <div className="p-3 bg-cyan-50 rounded">
                      <h5 className="font-medium text-cyan-900">Feedback Loop</h5>
                      <p className="text-sm text-cyan-700">Clinician validation for interpretation</p>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded">
                      <h5 className="font-medium text-emerald-900">Quality Metrics</h5>
                      <p className="text-sm text-emerald-700">Model performance and bias monitoring</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
