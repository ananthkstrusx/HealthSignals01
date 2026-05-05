import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';
import { 
  Brain, 
  Lock, 
  Shield, 
  Settings, 
  BarChart3,
  Cpu,
  Database,
  Code,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Play,
  Pause,
  RotateCcw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface FineTuningSession {
  id: string;
  session_name: string;
  model_type: string;
  training_status: string;
  base_model: string;
  target_capability: string;
  current_epoch: number;
  total_epochs: number;
  training_loss?: number;
  validation_loss?: number;
  performance_metrics: any;
  fairness_metrics: any;
  created_at: string;
  updated_at: string;
}

const GenomicsLLMFineTuning: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess, loading: mlAccessLoading } = useMLAccess();
  const [sessions, setSessions] = useState<FineTuningSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<FineTuningSession | null>(null);
  
  // New session form state
  const [sessionName, setSessionName] = useState('');
  const [modelType, setModelType] = useState('');
  const [baseModel, setBaseModel] = useState('');
  const [targetCapability, setTargetCapability] = useState('');
  const [totalEpochs, setTotalEpochs] = useState(10);
  const [batchSize, setBatchSize] = useState(32);
  const [learningRate, setLearningRate] = useState(0.0001);

  const modelTypes = [
    { id: 'DNABERT', name: 'DNABERT', description: 'DNA sequence analysis and variant classification' },
    { id: 'HyenaDNA', name: 'HyenaDNA', description: 'Long-range genomic sequence modeling' },
    { id: 'BioBERT', name: 'BioBERT', description: 'Biomedical text understanding and EHR analysis' },
    { id: 'BioGPT', name: 'BioGPT', description: 'Biomedical text generation and summarization' },
    { id: 'LLaMA-2', name: 'LLaMA-2', description: 'Multi-modal genomics fusion with LoRA adapters' },
    { id: 'Mistral', name: 'Mistral', description: 'Efficient multi-modal genomics reasoning' }
  ];

  const baseModels = {
    'DNABERT': ['zhihan1996/DNABERT-2-117M', 'zhihan1996/DNABERT-6'],
    'HyenaDNA': ['LongSafari/hyenadna-tiny-1k-seqlen', 'LongSafari/hyenadna-medium-160k-seqlen'],
    'BioBERT': ['dmis-lab/biobert-v1.1', 'microsoft/BiomedNLP-PubMedBERT-base-uncased-abstract'],
    'BioGPT': ['microsoft/biogpt', 'microsoft/BioGPT-Large'],
    'LLaMA-2': ['meta-llama/Llama-2-7b-hf', 'meta-llama/Llama-2-13b-hf'],
    'Mistral': ['mistralai/Mistral-7B-v0.1', 'mistralai/Mistral-7B-Instruct-v0.2']
  };

  const targetCapabilities = [
    'genomic_variant_classification',
    'disease_risk_prediction',
    'viral_susceptibility_analysis',
    'biomarker_interpretation',
    'clinical_text_analysis',
    'multi_modal_fusion',
    'fairness_calibration'
  ];

  useEffect(() => {
    fetchSessions();
  }, [user?.id]);

  const fetchSessions = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ai_genomics_llm_finetuning_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching sessions:', error);
        return;
      }

      setSessions(data || []);
    } catch (error) {
      console.error('Error in fetchSessions:', error);
    }
  };

  const createSession = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please log in to create fine-tuning sessions",
        variant: "destructive"
      });
      return;
    }

    if (!hasMLAccess) {
      toast({
        title: "Access Denied",
        description: "LLM fine-tuning requires authorized access",
        variant: "destructive"
      });
      return;
    }

    if (!sessionName || !modelType || !baseModel || !targetCapability) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      const sessionData = {
        user_id: user.id,
        session_name: sessionName,
        model_type: modelType,
        base_model: baseModel,
        target_capability: targetCapability,
        training_status: 'initializing',
        training_config: {
          total_epochs: totalEpochs,
          batch_size: batchSize,
          learning_rate: learningRate,
          optimizer: 'AdamW',
          scheduler: 'cosine',
          gradient_accumulation_steps: 8,
          fp16: true,
          use_lora: true
        },
        fairness_config: {
          enable_subgroup_adapters: true,
          demographic_groups: ['ethnicity', 'region', 'gender', 'age_group'],
          fairness_metrics: ['equalized_odds', 'demographic_parity', 'calibration'],
          bias_mitigation: true
        },
        total_epochs: totalEpochs,
        batch_size: batchSize,
        learning_rate: learningRate,
        lora_config: {
          r: 16,
          lora_alpha: 32,
          target_modules: ['q_proj', 'v_proj', 'k_proj', 'o_proj'],
          lora_dropout: 0.05,
          bias: 'none'
        }
      };

      const { data, error } = await supabase
        .from('ai_genomics_llm_finetuning_sessions')
        .insert(sessionData)
        .select()
        .single();

      if (error) {
        console.error('Error creating session:', error);
        toast({
          title: "Creation Failed",
          description: "Could not create fine-tuning session",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Session Created",
        description: `Fine-tuning session "${sessionName}" has been created`
      });

      // Reset form
      setSessionName('');
      setModelType('');
      setBaseModel('');
      setTargetCapability('');
      
      // Refresh sessions list
      fetchSessions();
    } catch (error) {
      console.error('Error in createSession:', error);
      toast({
        title: "Creation Error",
        description: "An error occurred while creating the session",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startTraining = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('ai_genomics_llm_finetuning_sessions')
        .update({
          training_status: 'training',
          started_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) {
        console.error('Error starting training:', error);
        return;
      }

      toast({
        title: "Training Started",
        description: "Fine-tuning training has been initiated"
      });

      fetchSessions();
    } catch (error) {
      console.error('Error in startTraining:', error);
    }
  };

  const stopTraining = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('ai_genomics_llm_finetuning_sessions')
        .update({
          training_status: 'stopped',
          completed_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) {
        console.error('Error stopping training:', error);
        return;
      }

      toast({
        title: "Training Stopped",
        description: "Fine-tuning training has been stopped"
      });

      fetchSessions();
    } catch (error) {
      console.error('Error in stopTraining:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'training': return <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />;
      case 'failed': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default: return <Cpu className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-600 dark:text-green-400';
      case 'training': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
      case 'failed': return 'bg-red-500/10 text-red-600 dark:text-red-400';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-500/20 bg-purple-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Lock className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            <div>
              <h3 className="font-semibold text-purple-900 dark:text-purple-300">Restricted Access - Genomics LLM Interpretation</h3>
              <p className="text-sm text-purple-700 dark:text-purple-400">
                Advanced interpretation platform for genomics AI models. Access limited to authorized personnel.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="sessions" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-4 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="sessions" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Sessions</TabsTrigger>
              <TabsTrigger value="create" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Create</TabsTrigger>
              <TabsTrigger value="monitoring" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Monitoring</TabsTrigger>
              <TabsTrigger value="documentation" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Docs</TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                LLM Interpretation Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <div className="text-center py-8">
                  <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No interpretation sessions found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session) => (
                    <div key={session.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <h4 className="font-semibold">{session.session_name}</h4>
                          <Badge className={getStatusColor(session.training_status)}>
                            {getStatusIcon(session.training_status)}
                            {session.training_status}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          {session.training_status === 'initializing' && (
                            <Button size="sm" onClick={() => startTraining(session.id)}>
                              <Play className="h-4 w-4 mr-1" />
                              Start
                            </Button>
                          )}
                          {session.training_status === 'training' && (
                            <Button size="sm" variant="outline" onClick={() => stopTraining(session.id)}>
                              <Pause className="h-4 w-4 mr-1" />
                              Stop
                            </Button>
                          )}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Model:</span>
                          <br />
                          <span className="font-medium">{session.model_type}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Base Model:</span>
                          <br />
                          <span className="font-medium">{session.base_model}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Progress:</span>
                          <br />
                          <span className="font-medium">{session.current_epoch}/{session.total_epochs} epochs</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Target:</span>
                          <br />
                          <span className="font-medium">{session.target_capability}</span>
                        </div>
                      </div>
                      
                      {session.training_status === 'training' && (
                        <div className="mt-4">
                          <Progress 
                            value={(session.current_epoch / session.total_epochs) * 100} 
                            className="w-full" 
                          />
                          <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>Epoch {session.current_epoch}</span>
                            <span>{Math.round((session.current_epoch / session.total_epochs) * 100)}%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create New Interpretation Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="session-name">Session Name *</Label>
                  <Input
                    id="session-name"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    placeholder="Genomics-DNABERT-COVID-v1"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="model-type">Model Type *</Label>
                  <Select value={modelType} onValueChange={setModelType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select model type" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelTypes.map(model => (
                        <SelectItem key={model.id} value={model.id}>
                          <div>
                            <div className="font-medium">{model.name}</div>
                            <div className="text-xs text-muted-foreground">{model.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="base-model">Base Model *</Label>
                  <Select value={baseModel} onValueChange={setBaseModel} disabled={!modelType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select base model" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelType && baseModels[modelType as keyof typeof baseModels]?.map(model => (
                        <SelectItem key={model} value={model}>{model}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="target-capability">Target Capability *</Label>
                  <Select value={targetCapability} onValueChange={setTargetCapability}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select target capability" />
                    </SelectTrigger>
                    <SelectContent>
                      {targetCapabilities.map(capability => (
                        <SelectItem key={capability} value={capability}>
                          {capability.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="epochs">Total Epochs</Label>
                  <Input
                    id="epochs"
                    type="number"
                    min="1"
                    max="100"
                    value={totalEpochs}
                    onChange={(e) => setTotalEpochs(parseInt(e.target.value) || 10)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="batch-size">Batch Size</Label>
                  <Input
                    id="batch-size"
                    type="number"
                    min="1"
                    max="128"
                    value={batchSize}
                    onChange={(e) => setBatchSize(parseInt(e.target.value) || 32)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="learning-rate">Learning Rate</Label>
                  <Input
                    id="learning-rate"
                    type="number"
                    step="0.00001"
                    min="0.00001"
                    max="0.01"
                    value={learningRate}
                    onChange={(e) => setLearningRate(parseFloat(e.target.value) || 0.0001)}
                  />
                </div>
              </div>
              
              <Button 
                onClick={createSession} 
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Session...
                  </>
                ) : (
                  <>
                    <Brain className="mr-2 h-4 w-4" />
                    Create Interpretation Session
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Training Monitoring & Fairness Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  Real-time monitoring dashboard for training metrics and fairness evaluation
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Select a training session to view detailed metrics
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documentation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>LLM Interpretation Documentation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Model Architecture */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  Supported Model Architectures
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h5 className="font-medium">Genomic Sequence Models</h5>
                    <ul className="list-disc list-inside space-y-1 mt-2">
                      <li>DNABERT: k-mer based DNA sequence understanding</li>
                      <li>HyenaDNA: Long-range genomic context modeling</li>
                    </ul>
                  </div>
                  <div>
                    <h5 className="font-medium">Biomedical Language Models</h5>
                    <ul className="list-disc list-inside space-y-1 mt-2">
                      <li>BioBERT: Biomedical text comprehension</li>
                      <li>BioGPT: Clinical text generation</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Training Pipeline */}
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  Training Pipeline
                </h4>
                <div className="space-y-2 text-sm">
                  <div><strong>1. Data Preprocessing:</strong> Genomic tokenization, multimodal assembly</div>
                  <div><strong>2. Model Preparation:</strong> LoRA adapter configuration, mixed precision setup</div>
                  <div><strong>3. Fairness Training:</strong> Subgroup adapter training for demographic equity</div>
                  <div><strong>4. Evaluation:</strong> Performance metrics and bias assessment</div>
                </div>
              </div>

              {/* Security & Access */}
              <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-400">
                <div className="flex items-start gap-3">
                  <Lock className="h-4 w-4 text-yellow-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-yellow-800">Security & Restricted Access</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      LLM interpretation is restricted to authorized personnel only:
                    </p>
                    <ul className="text-sm text-yellow-700 mt-2 list-disc list-inside">
                      <li>asubramanian@trustr.ai</li>
                      <li>asubramanian@forecura.ai</li>
                    </ul>
                    <p className="text-sm text-yellow-700 mt-2">
                      All training data, model artifacts, and access logs are encrypted and audited.
                    </p>
                  </div>
                </div>
              </div>

              {/* Fairness Strategy */}
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Fairness & Bias Mitigation
                </h4>
                <div className="space-y-2 text-sm">
                  <div><strong>Subgroup Adapters:</strong> Per-demographic LoRA adapters for equitable performance</div>
                  <div><strong>Fairness Metrics:</strong> Equalized odds, demographic parity, calibration assessment</div>
                  <div><strong>Bias Auditing:</strong> FiSCo-style claim decomposition and group-level analysis</div>
                  <div><strong>Continuous Monitoring:</strong> Real-time fairness tracking during training</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GenomicsLLMFineTuning;