
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Brain, Play, Pause, Settings, Database, TrendingUp, Globe, Cpu, Download, Upload } from 'lucide-react';
import { useEcgLlmFinetuning } from '@/hooks/useEcgLlmFinetuning';

export function LlmFineTuningPanel() {
  const { sessions, loading, hasAccess, createSession, startTraining, updateSession } = useEcgLlmFinetuning();
  const [newSession, setNewSession] = useState({
    session_name: '',
    model_name: 'PULSE-7B',
    model_type: 'multimodal_ecg',
    total_epochs: 10,
    learning_rate: 0.001,
    batch_size: 16,
    dataset_config: {
      ecg_images: true,
      ecg_signals: true,
      clinical_reports: true,
      reduced_lead: true,
      cultural_contexts: ['english', 'tamil', 'hindi']
    },
    deployment_config: {
      target_platform: 'huggingface',
      quantization: true,
      mobile_optimized: false
    }
  });

  if (!hasAccess) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6" />
            LLM Interpretation
            <Badge variant="destructive">Access Restricted</Badge>
          </CardTitle>
          <CardDescription>
            This feature is only available to authorized users
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Brain className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Access to LLM interpretation is restricted to authorized personnel only.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleCreateSession = async () => {
    if (!newSession.session_name) return;

    const session = await createSession({
      session_name: newSession.session_name,
      model_name: newSession.model_name,
      model_type: newSession.model_type,
      training_config: {
        dataset_config: newSession.dataset_config,
        deployment_config: newSession.deployment_config,
        pulse7b_config: {
          instruction_tuning: true,
          ecg_bench_evaluation: true,
          mimic_iv_training: true,
          ptb_xl_training: true
        },
        meit_config: {
          signal_alignment: true,
          multimodal_tuning: true,
          cultural_adaptation: true,
          report_generation: true
        }
      },
      dataset_size: 0,
      total_epochs: newSession.total_epochs,
      current_epoch: 0,
      training_status: 'initializing',
      training_progress: 0,
      learning_rate: newSession.learning_rate,
      batch_size: newSession.batch_size,
      metrics_history: [],
      model_artifacts: {},
      deployment_config: newSession.deployment_config,
    });

    if (session) {
      setNewSession(prev => ({ ...prev, session_name: '' }));
    }
  };

  const handleStartTraining = async (sessionId: string) => {
    await startTraining(sessionId);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading LLM Interpretation...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6" />
            ECG LLM Interpretation
            <Badge variant="outline">PULSE-7B & MEIT</Badge>
            <Badge variant="default">Open Source Ready</Badge>
          </CardTitle>
          <CardDescription>
            Fine-tune specialized LLMs for ECG interpretation and clinical report generation with cultural adaptation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="sessions" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="sessions">
                <Database className="h-4 w-4 mr-2" />
                Sessions
              </TabsTrigger>
              <TabsTrigger value="create">
                <Play className="h-4 w-4 mr-2" />
                Create
              </TabsTrigger>
              <TabsTrigger value="models">
                <Brain className="h-4 w-4 mr-2" />
                Models
              </TabsTrigger>
              <TabsTrigger value="deployment">
                <Download className="h-4 w-4 mr-2" />
                Deploy
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sessions" className="space-y-4">
              <div className="grid gap-4">
                {sessions.length === 0 ? (
                  <div className="text-center py-8">
                    <Brain className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No LLM interpretation sessions yet</p>
                  </div>
                ) : (
                  sessions.map((session) => (
                    <Card key={session.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg">{session.session_name}</CardTitle>
                            <CardDescription>
                              {session.model_name} - {session.model_type}
                            </CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={
                              session.training_status === 'completed' ? 'default' :
                              session.training_status === 'training' ? 'secondary' :
                              session.training_status === 'failed' ? 'destructive' : 'outline'
                            }>
                              {session.training_status}
                            </Badge>
                            {session.training_status === 'initializing' && (
                              <Button 
                                size="sm" 
                                onClick={() => handleStartTraining(session.id!)}
                              >
                                <Play className="h-4 w-4 mr-2" />
                                Start
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                          <div>
                            <p className="text-sm font-medium">Progress</p>
                            <p className="text-2xl font-bold">{session.training_progress}%</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Epochs</p>
                            <p className="text-2xl font-bold">{session.current_epoch}/{session.total_epochs}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Accuracy</p>
                            <p className="text-2xl font-bold">{session.accuracy ? `${(session.accuracy * 100).toFixed(1)}%` : 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium">Loss</p>
                            <p className="text-2xl font-bold">{session.training_loss ? session.training_loss.toFixed(4) : 'N/A'}</p>
                          </div>
                        </div>
                        {session.training_progress > 0 && (
                          <Progress value={session.training_progress} className="mb-4" />
                        )}
                        {session.error_details && (
                          <div className="bg-destructive/10 border border-destructive/20 rounded p-3 text-sm text-destructive">
                            {session.error_details}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            <TabsContent value="create" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Fine-tuning Session</CardTitle>
                  <CardDescription>
                    Configure a new LLM interpretation session for ECG analysis
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="sessionName">Session Name</Label>
                      <Input
                        id="sessionName"
                        value={newSession.session_name}
                        onChange={(e) => setNewSession(prev => ({ ...prev, session_name: e.target.value }))}
                        placeholder="ECG Cultural Adaptation v1.0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="modelName">Model</Label>
                      <Select 
                        value={newSession.model_name} 
                        onValueChange={(value) => setNewSession(prev => ({ ...prev, model_name: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PULSE-7B">PULSE-7B (ECG Comprehension)</SelectItem>
                          <SelectItem value="MEIT">MEIT (Report Generation)</SelectItem>
                          <SelectItem value="PULSE-7B-MEIT">Hybrid (Both Models)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="epochs">Total Epochs</Label>
                      <Input
                        id="epochs"
                        type="number"
                        value={newSession.total_epochs}
                        onChange={(e) => setNewSession(prev => ({ ...prev, total_epochs: parseInt(e.target.value) }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="learningRate">Learning Rate</Label>
                      <Input
                        id="learningRate"
                        type="number"
                        step="0.0001"
                        value={newSession.learning_rate}
                        onChange={(e) => setNewSession(prev => ({ ...prev, learning_rate: parseFloat(e.target.value) }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="batchSize">Batch Size</Label>
                      <Input
                        id="batchSize"
                        type="number"
                        value={newSession.batch_size}
                        onChange={(e) => setNewSession(prev => ({ ...prev, batch_size: parseInt(e.target.value) }))}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label>Dataset Configuration</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="ecgImages">ECG Images (PULSE-7B)</Label>
                        <Switch 
                          id="ecgImages"
                          checked={newSession.dataset_config.ecg_images}
                          onCheckedChange={(checked) => setNewSession(prev => ({
                            ...prev,
                            dataset_config: { ...prev.dataset_config, ecg_images: checked }
                          }))}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="ecgSignals">ECG Signals (MEIT)</Label>
                        <Switch 
                          id="ecgSignals"
                          checked={newSession.dataset_config.ecg_signals}
                          onCheckedChange={(checked) => setNewSession(prev => ({
                            ...prev,
                            dataset_config: { ...prev.dataset_config, ecg_signals: checked }
                          }))}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="clinicalReports">Clinical Reports</Label>
                        <Switch 
                          id="clinicalReports"
                          checked={newSession.dataset_config.clinical_reports}
                          onCheckedChange={(checked) => setNewSession(prev => ({
                            ...prev,
                            dataset_config: { ...prev.dataset_config, clinical_reports: checked }
                          }))}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="reducedLead">Reduced-Lead ECG</Label>
                        <Switch 
                          id="reducedLead"
                          checked={newSession.dataset_config.reduced_lead}
                          onCheckedChange={(checked) => setNewSession(prev => ({
                            ...prev,
                            dataset_config: { ...prev.dataset_config, reduced_lead: checked }
                          }))}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label>Deployment Configuration</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="targetPlatform">Target Platform</Label>
                        <Select 
                          value={newSession.deployment_config.target_platform} 
                          onValueChange={(value) => setNewSession(prev => ({
                            ...prev,
                            deployment_config: { ...prev.deployment_config, target_platform: value }
                          }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="huggingface">Hugging Face</SelectItem>
                            <SelectItem value="github">GitHub</SelectItem>
                            <SelectItem value="local">Local Deployment</SelectItem>
                            <SelectItem value="cloud">Cloud Services</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="mobileOptimized">Mobile Optimized</Label>
                        <Switch 
                          id="mobileOptimized"
                          checked={newSession.deployment_config.mobile_optimized}
                          onCheckedChange={(checked) => setNewSession(prev => ({
                            ...prev,
                            deployment_config: { ...prev.deployment_config, mobile_optimized: checked }
                          }))}
                        />
                      </div>
                    </div>
                  </div>

                  <Button 
                    onClick={handleCreateSession}
                    disabled={!newSession.session_name}
                    className="w-full"
                  >
                    <Brain className="h-4 w-4 mr-2" />
                    Create Fine-tuning Session
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="models" className="space-y-4">
              <div className="grid gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      PULSE-7B
                      <Badge variant="outline">Apache 2.0</Badge>
                    </CardTitle>
                    <CardDescription>
                      Multimodal ECG comprehension model trained on 1.2M+ ECG image-text pairs
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Key Features</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• ECGInstruct training dataset</li>
                          <li>• ECGBench evaluation (9 datasets)</li>
                          <li>• 15-30% performance improvement</li>
                          <li>• Mobile UX optimized</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Use Cases</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• Abnormality detection</li>
                          <li>• Waveform analysis</li>
                          <li>• Printed ECG interpretation</li>
                          <li>• Home device integration</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Cpu className="h-5 w-5" />
                      MEIT
                      <Badge variant="outline">Open Source</Badge>
                    </CardTitle>
                    <CardDescription>
                      Multimodal ECG report generation with cultural adaptation
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold mb-2">Key Features</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• 800K+ report training data</li>
                          <li>• MIMIC-IV & PTB-XL datasets</li>
                          <li>• Zero-shot generalization</li>
                          <li>• Signal perturbation resilience</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2">Cultural Adaptation</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• Tamil report templates</li>
                          <li>• Hindi localization</li>
                          <li>• Expert-aligned outputs</li>
                          <li>• Real-time generation</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="deployment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    Deployment Options
                  </CardTitle>
                  <CardDescription>
                    Deploy fine-tuned models for production use
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Hugging Face</CardTitle>
                          <CardDescription>Public model repository</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button className="w-full" variant="outline">
                            <Upload className="h-4 w-4 mr-2" />
                            Deploy to Hub
                          </Button>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">GitHub</CardTitle>
                          <CardDescription>Open source release</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button className="w-full" variant="outline">
                            <Download className="h-4 w-4 mr-2" />
                            Generate Release
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Mobile Deployment</CardTitle>
                          <CardDescription>ONNX quantized models</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button className="w-full" variant="outline">
                            <Cpu className="h-4 w-4 mr-2" />
                            Export Mobile
                          </Button>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Cloud Services</CardTitle>
                          <CardDescription>API endpoint deployment</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Button className="w-full" variant="outline">
                            <Globe className="h-4 w-4 mr-2" />
                            Deploy API
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
