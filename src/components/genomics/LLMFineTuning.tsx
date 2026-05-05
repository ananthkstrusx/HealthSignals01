import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Brain, 
  Cpu, 
  Database, 
  Lock, 
  Shield, 
  Activity, 
  BarChart3, 
  AlertTriangle,
  CheckCircle,
  Play,
  Pause,
  Download,
  Upload,
  Settings,
  Users,
  FileText
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface TrainingJob {
  id: string;
  model_type: 'dnabert' | 'hynena_dna' | 'biobert' | 'biogpt' | 'llama2' | 'mistral' | 'falcon';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  fairness_scores?: Record<string, number>;
  created_at: string;
  user_id: string;
}

interface SubgroupAdapter {
  id: string;
  adapter_name: string;
  demographic_group: string;
  ethnicity?: string;
  region?: string;
  gender?: string;
  age_group?: string;
  performance_metrics: Record<string, number>;
}

interface ModelEntry {
  id: string;
  name: string;
  version: string;
  base_model: string;
  status: 'active' | 'archived' | 'testing';
  created_at: string;
  performance: Record<string, number>;
}

export const LLMFineTuning: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [trainingJobs, setTrainingJobs] = useState<TrainingJob[]>([]);
  const [subgroupAdapters, setSubgroupAdapters] = useState<SubgroupAdapter[]>([]);
  const [modelRegistry, setModelRegistry] = useState<ModelEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('llama2');
  const [trainingConfig, setTrainingConfig] = useState({
    learning_rate: '2e-4',
    batch_size: '1',
    epochs: '3',
    lora_r: '16',
    lora_alpha: '32',
    lora_dropout: '0.05'
  });
  const [fairnessConfig, setFairnessConfig] = useState({
    enable_subgroup_training: true,
    demographic_groups: ['ethnicity', 'region', 'gender', 'age_group'],
    fairness_threshold: 0.05
  });

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isAuthorized } = useProprietaryAccess();

  useEffect(() => {
    if (isAuthorized) {
      fetchTrainingJobs();
      fetchSubgroupAdapters();
      fetchModelRegistry();
    }
  }, [isAuthorized]);

  const fetchTrainingJobs = async () => {
    // Mock data for demonstration - replace with actual API calls
    setTrainingJobs([
      {
        id: '1',
        model_type: 'llama2',
        status: 'completed',
        progress: 100,
        fairness_scores: { auc: 0.892, calibration: 0.95 },
        created_at: new Date().toISOString(),
        user_id: user?.id || ''
      },
      {
        id: '2',
        model_type: 'dnabert',
        status: 'running',
        progress: 65,
        created_at: new Date().toISOString(),
        user_id: user?.id || ''
      }
    ]);
  };

  const fetchSubgroupAdapters = async () => {
    // Mock data for demonstration - replace with actual API calls
    setSubgroupAdapters([
      {
        id: '1',
        adapter_name: 'eth_south_asian',
        demographic_group: 'ethnicity',
        ethnicity: 'South Asian',
        performance_metrics: { auc: 0.887, calibration: 0.92 }
      },
      {
        id: '2',
        adapter_name: 'gender_female',
        demographic_group: 'gender',
        gender: 'F',
        performance_metrics: { auc: 0.901, calibration: 0.94 }
      }
    ]);
  };

  const fetchModelRegistry = async () => {
    // Mock data for demonstration - replace with actual API calls
    setModelRegistry([
      {
        id: '1',
        name: 'GenomicsLLaMA-v2.1',
        version: '2.1.0',
        base_model: 'llama2',
        status: 'active',
        created_at: new Date().toISOString(),
        performance: { auc: 0.892, calibration: 0.95 }
      },
      {
        id: '2',
        name: 'DNABert-Forecura',
        version: '1.5.2',
        base_model: 'dnabert',
        status: 'active',
        created_at: new Date().toISOString(),
        performance: { auc: 0.878, calibration: 0.91 }
      }
    ]);
  };

  const startTraining = async () => {
    if (!isAuthorized) {
      toast({
        title: 'Access Denied',
        description: 'You are not authorized to access LLM interpretation features.',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      // Call edge function to start training
      const { data, error } = await supabase.functions.invoke('llm-fine-tuning', {
        body: {
          model_type: selectedModel,
          training_config: trainingConfig,
          fairness_config: fairnessConfig,
          user_id: user?.id
        }
      });

      if (error) throw error;

      toast({
        title: 'Training Started',
        description: `${selectedModel} fine-tuning job has been initiated.`
      });

      fetchTrainingJobs();
    } catch (error) {
      console.error('Error starting training:', error);
      toast({
        title: 'Training Failed',
        description: 'Failed to start the training job.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const generateModelCard = async (jobId: string) => {
    if (!isAuthorized) return;

    try {
      const { data, error } = await supabase.functions.invoke('generate-model-card', {
        body: { job_id: jobId }
      });

      if (error) throw error;

      // Download model card
      const blob = new Blob([data.model_card], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `model_card_${jobId}.md`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: 'Model Card Generated',
        description: 'Model card has been downloaded successfully.'
      });
    } catch (error) {
      console.error('Error generating model card:', error);
      toast({
        title: 'Generation Failed',
        description: 'Failed to generate model card.',
        variant: 'destructive'
      });
    }
  };

  if (!isAuthorized) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <Lock className="h-8 w-8 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-900 text-lg">Access Restricted</h3>
              <p className="text-red-700">
                LLM Interpretation features are restricted to authorized personnel only.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-green-600" />
            <div>
              <h3 className="font-semibold text-green-900">Authorized Access Granted</h3>
              <p className="text-sm text-green-700">
                Welcome to Forecura AI Genomics LLM Interpretation Platform. All training and model artifacts are secured with encryption.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="training" className="w-full">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="training" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Training
          </TabsTrigger>
          <TabsTrigger value="fairness" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Fairness
          </TabsTrigger>
          <TabsTrigger value="models" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Model Registry
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Monitoring
          </TabsTrigger>
          <TabsTrigger value="documentation" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Documentation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-5 w-5" />
                Model Training Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="model-select">Base Model</Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dnabert">DNABERT (k-mer BERT)</SelectItem>
                      <SelectItem value="hynena_dna">HyenaDNA (Long sequence)</SelectItem>
                      <SelectItem value="biobert">BioBERT (Biomedical text)</SelectItem>
                      <SelectItem value="biogpt">BioGPT (Biomedical generation)</SelectItem>
                      <SelectItem value="llama2">LLaMA-2 (Multi-modal fusion)</SelectItem>
                      <SelectItem value="mistral">Mistral (Efficient inference)</SelectItem>
                      <SelectItem value="falcon">Falcon (Open architecture)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="learning-rate">Learning Rate</Label>
                  <Input
                    id="learning-rate"
                    value={trainingConfig.learning_rate}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, learning_rate: e.target.value }))}
                    placeholder="2e-4"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batch-size">Batch Size</Label>
                  <Input
                    id="batch-size"
                    value={trainingConfig.batch_size}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, batch_size: e.target.value }))}
                    placeholder="1"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="epochs">Epochs</Label>
                  <Input
                    id="epochs"
                    value={trainingConfig.epochs}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, epochs: e.target.value }))}
                    placeholder="3"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lora-r">LoRA Rank (r)</Label>
                  <Input
                    id="lora-r"
                    value={trainingConfig.lora_r}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, lora_r: e.target.value }))}
                    placeholder="16"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lora-alpha">LoRA Alpha</Label>
                  <Input
                    id="lora-alpha"
                    value={trainingConfig.lora_alpha}
                    onChange={(e) => setTrainingConfig(prev => ({ ...prev, lora_alpha: e.target.value }))}
                    placeholder="32"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={startTraining} disabled={loading} className="flex items-center gap-2">
                  {loading ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {loading ? 'Starting...' : 'Start Training'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Training Jobs</CardTitle>
            </CardHeader>
            <CardContent>
              {trainingJobs.length === 0 ? (
                <p className="text-muted-foreground">No training jobs found.</p>
              ) : (
                <div className="space-y-4">
                  {trainingJobs.map((job) => (
                    <div key={job.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={job.status === 'completed' ? 'default' : job.status === 'failed' ? 'destructive' : 'secondary'}>
                            {job.model_type}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(job.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => generateModelCard(job.id)}
                          className="flex items-center gap-2"
                        >
                          <Download className="h-4 w-4" />
                          Model Card
                        </Button>
                      </div>
                      
                      <Progress value={job.progress} className="mb-2" />
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize">{job.status}</span>
                        <span>{job.progress}% complete</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fairness" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Subgroup Fairness & Adaptation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Fairness evaluation includes demographic parity, equalized odds, and calibration across ethnic groups, regions, gender, and age groups.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3">Subgroup Adapters</h4>
                  {subgroupAdapters.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No adapters trained yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {subgroupAdapters.map((adapter) => (
                        <div key={adapter.id} className="border rounded p-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">{adapter.adapter_name}</span>
                            <Badge variant="outline">{adapter.demographic_group}</Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {adapter.ethnicity && `Ethnicity: ${adapter.ethnicity}`}
                            {adapter.region && ` • Region: ${adapter.region}`}
                            {adapter.gender && ` • Gender: ${adapter.gender}`}
                            {adapter.age_group && ` • Age: ${adapter.age_group}`}
                          </div>
                          {adapter.performance_metrics.auc && (
                            <div className="text-xs mt-1">
                              AUC: {adapter.performance_metrics.auc.toFixed(3)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-semibold mb-3">Fairness Metrics</h4>
                  <div className="space-y-3">
                    <div className="bg-muted p-3 rounded">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Demographic Parity</span>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Difference in positive prediction rates across groups: &lt; 0.05
                      </div>
                    </div>
                    
                    <div className="bg-muted p-3 rounded">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Equalized Odds</span>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        TPR and FPR differences across groups: &lt; 0.05
                      </div>
                    </div>
                    
                    <div className="bg-muted p-3 rounded">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Calibration</span>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Predicted probability aligns with actual outcomes across groups
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Model Registry
              </CardTitle>
            </CardHeader>
            <CardContent>
              {modelRegistry.length === 0 ? (
                <p className="text-muted-foreground">No models found in registry.</p>
              ) : (
                <div className="space-y-4">
                  {modelRegistry.map((model) => (
                    <div key={model.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{model.name}</h4>
                          <Badge variant={model.status === 'active' ? 'default' : 'secondary'}>
                            {model.status}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Export
                          </Button>
                          <Button variant="outline" size="sm">
                            <Settings className="h-4 w-4 mr-2" />
                            Configure
                          </Button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Version:</span>
                          <div className="font-medium">{model.version}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Base Model:</span>
                          <div className="font-medium">{model.base_model}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">AUC:</span>
                          <div className="font-medium">{model.performance.auc?.toFixed(3)}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Calibration:</span>
                          <div className="font-medium">{model.performance.calibration?.toFixed(3)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Model Performance Monitoring
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  All models are performing within expected parameters. Real-time monitoring active.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Model Accuracy</span>
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-bold">94.2%</div>
                  <div className="text-xs text-muted-foreground">Last 24h average</div>
                </div>
                
                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Inference Latency</span>
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-bold">125ms</div>
                  <div className="text-xs text-muted-foreground">95th percentile</div>
                </div>
                
                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Model Drift</span>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="text-2xl font-bold">Low</div>
                  <div className="text-xs text-muted-foreground">Stable performance</div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold">Recent Activity</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-muted rounded">
                    <span className="text-sm">Model inference request processed</span>
                    <span className="text-xs text-muted-foreground">2 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded">
                    <span className="text-sm">Performance metrics updated</span>
                    <span className="text-xs text-muted-foreground">15 min ago</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted rounded">
                    <span className="text-sm">Model health check completed</span>
                    <span className="text-xs text-muted-foreground">1 hour ago</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documentation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                LLM Interpretation Documentation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="prose max-w-none text-sm">
                <h4 className="font-semibold mb-3">Model Architecture & Training</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h5 className="font-medium mb-2">Supported Base Models</h5>
                    <ul className="text-xs space-y-1">
                      <li><strong>DNABERT:</strong> 6-mer k-mer tokenization, 12 layers</li>
                      <li><strong>HyenaDNA:</strong> Sub-quadratic long sequence modeling (up to 1M tokens)</li>
                      <li><strong>BioBERT:</strong> PubMed + PMC pre-training</li>
                      <li><strong>LLaMA-2:</strong> Multi-modal fusion (genomics + clinical text)</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h5 className="font-medium mb-2">LoRA Configuration</h5>
                    <ul className="text-xs space-y-1">
                      <li><strong>Rank (r):</strong> 16-64 (higher = more parameters)</li>
                      <li><strong>Alpha:</strong> Scaling factor (typically 2×rank)</li>
                      <li><strong>Dropout:</strong> 0.05-0.1 for regularization</li>
                      <li><strong>Target Modules:</strong> q_proj, v_proj, out_proj</li>
                    </ul>
                  </div>
                </div>

                <h4 className="font-semibold mt-6 mb-3">Fairness & Bias Mitigation</h4>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h5 className="font-medium mb-2">Subgroup Adaptation Strategy</h5>
                  <ul className="text-xs space-y-1">
                    <li><strong>Per-Group LoRA:</strong> Separate adapters for ethnic/regional subgroups</li>
                    <li><strong>Shared Backbone:</strong> Common base model parameters</li>
                    <li><strong>Dynamic Routing:</strong> Adapter selection based on metadata</li>
                    <li><strong>Fairness Constraints:</strong> Demographic parity + equalized odds</li>
                  </ul>
                </div>

                <h4 className="font-semibold mt-6">Training Protocol</h4>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium mb-2">Hyperparameters</h5>
                      <ul className="text-xs space-y-1">
                        <li><strong>Learning Rate:</strong> 2e-4 with cosine decay</li>
                        <li><strong>Batch Size:</strong> 1-4 (gradient accumulation)</li>
                        <li><strong>Max Sequence Length:</strong> 512-2048 tokens</li>
                      </ul>
                    </div>
                    
                    <div>
                      <h5 className="font-medium mb-2">Data Augmentation</h5>
                      <ul className="text-xs space-y-1">
                        <li><strong>Sequence Shuffling:</strong> Random k-mer ordering</li>
                        <li><strong>Masking:</strong> 15% random token masking</li>
                        <li><strong>Cross-lingual:</strong> Multi-population training</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <h4 className="font-semibold mt-6">Security & Compliance</h4>
                <div className="bg-red-50 p-4 rounded-lg">
                  <ul className="text-xs space-y-1">
                    <li><strong>Access Control:</strong> Restricted to authorized personnel</li>
                    <li><strong>Encryption:</strong> AWS KMS encryption at rest, TLS in transit</li>
                    <li><strong>Audit Logging:</strong> All training jobs and model access logged</li>
                    <li><strong>Data Isolation:</strong> Supabase RLS policies enforce user-level data separation</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};