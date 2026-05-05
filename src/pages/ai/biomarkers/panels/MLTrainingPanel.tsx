import { useState } from 'react';
import { 
  Brain, Upload, Play, CheckCircle, Clock, Sparkles, Users, 
  TrendingUp, BarChart3, Activity, Target, Gauge, FlaskConical,
  Database, Zap, Settings2, RefreshCw, Eye, Download, FileUp
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type MLPanel = 'auto-train' | 'population' | 'optimize' | 'analysis' | 'performance' | 'monitor' | 'evaluate' | 'clinical-accuracy';

interface PanelConfig {
  id: MLPanel;
  label: string;
  icon: React.ElementType;
}

interface PanelGroup {
  title: string;
  panels: PanelConfig[];
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Training',
    panels: [
      { id: 'auto-train', label: 'Auto-Train', icon: Sparkles },
      { id: 'population', label: 'Population', icon: Users },
    ]
  },
  {
    title: 'Optimization',
    panels: [
      { id: 'optimize', label: 'Optimize', icon: TrendingUp },
      { id: 'analysis', label: 'Analysis', icon: BarChart3 },
    ]
  },
  {
    title: 'Metrics',
    panels: [
      { id: 'performance', label: 'Performance', icon: Activity },
      { id: 'monitor', label: 'Monitor', icon: Gauge },
    ]
  },
  {
    title: 'Validation',
    panels: [
      { id: 'evaluate', label: 'Evaluate', icon: FlaskConical },
      { id: 'clinical-accuracy', label: 'Clinical Accuracy', icon: Target },
    ]
  },
];

const trainingModels = [
  { name: 'Hemoglobin Predictor', status: 'trained', accuracy: 94.2, lastTrained: '2 days ago' },
  { name: 'HbA1c Estimator', status: 'trained', accuracy: 91.8, lastTrained: '3 days ago' },
  { name: 'Cholesterol Model', status: 'training', accuracy: 88.5, progress: 67 },
  { name: 'Bilirubin Analyzer', status: 'queued', accuracy: null, lastTrained: null },
  { name: 'Blood Glucose Predictor', status: 'trained', accuracy: 93.1, lastTrained: '1 day ago' },
  { name: 'SpO2 Estimator', status: 'trained', accuracy: 96.4, lastTrained: '4 hours ago' }
];

const populationDatasets = [
  { region: 'Global', fitzpatrick: 'I-VI', ageRange: '15-82', samples: '450K', status: 'active' },
  { region: 'South Asia', fitzpatrick: 'III-V', ageRange: '18-75', samples: '125K', status: 'active' },
  { region: 'East Asia', fitzpatrick: 'II-IV', ageRange: '20-80', samples: '98K', status: 'active' },
  { region: 'Africa', fitzpatrick: 'IV-VI', ageRange: '16-70', samples: '87K', status: 'pending' },
  { region: 'Europe', fitzpatrick: 'I-III', ageRange: '18-85', samples: '156K', status: 'active' }
];

const performanceMetrics = [
  { metric: 'Mean Absolute Error', value: '0.42', target: '< 0.5', status: 'pass' },
  { metric: 'R² Score', value: '0.94', target: '> 0.90', status: 'pass' },
  { metric: 'Precision', value: '93.2%', target: '> 90%', status: 'pass' },
  { metric: 'Recall', value: '91.8%', target: '> 90%', status: 'pass' },
  { metric: 'F1 Score', value: '92.5%', target: '> 90%', status: 'pass' },
  { metric: 'RMSE', value: '0.68', target: '< 0.75', status: 'pass' }
];

export function MLTrainingPanel() {
  const [activePanel, setActivePanel] = useState<MLPanel>('auto-train');

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap",
          isActive && "bg-primary text-primary-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span className="hidden sm:inline">{panel.label}</span>
        <span className="sm:hidden">{panel.label.split(' ')[0]}</span>
      </Button>
    );
  };

  const renderPanelGroup = (group: PanelGroup, index: number) => (
    <div 
      key={group.title} 
      className={cn(
        "space-y-2",
        index > 0 && "pt-3 border-t border-border"
      )}
    >
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {group.title}
      </div>
      <div className="flex flex-wrap gap-2">
        {group.panels.map(renderButton)}
      </div>
    </div>
  );

  const renderPanel = () => {
    switch (activePanel) {
      case 'auto-train':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <MetricCardCompact label="Active Models" value="12" icon={Brain} />
              <MetricCardCompact label="Training Jobs" value="3" icon={RefreshCw} variant="blue" />
              <MetricCardCompact label="Avg Accuracy" value="92.4%" icon={Target} variant="green" />
              <MetricCardCompact label="Datasets" value="1.2M" icon={Database} />
            </div>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-violet-500" />
                      Auto-Training Queue
                    </CardTitle>
                    <CardDescription>Automated model training with continuous learning</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      <Settings2 className="h-4 w-4 mr-2" />
                      Configure
                    </Button>
                    <Button size="sm">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Dataset
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {trainingModels.map((model) => (
                    <ModelStatusRow key={model.name} model={model} />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        );
      case 'population':
        return (
          <div className="space-y-4">
            <Card className="bg-gradient-to-r from-violet-500/5 to-background">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-violet-500/10">
                      <Users className="h-5 w-5 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">Biomarker ML Training Data Generation - Global Population</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Generate synthetic biomarker training data with diverse demographic representation
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-violet-500/10 text-violet-700 dark:text-violet-300">
                      Fitzpatrick I-VI
                    </Badge>
                    <Badge className="bg-amber-500 text-white">
                      Ages 15-82
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-3">
              {populationDatasets.map((dataset) => (
                <Card key={dataset.region} className="hover:shadow-md transition-shadow">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-lg bg-muted">
                          <Database className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <div className="font-medium">{dataset.region} Dataset</div>
                          <div className="text-xs text-muted-foreground">
                            Fitzpatrick {dataset.fitzpatrick} • Ages {dataset.ageRange}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline">{dataset.samples} samples</Badge>
                        <Badge 
                          variant={dataset.status === 'active' ? 'default' : 'secondary'}
                          className={dataset.status === 'active' ? 'bg-green-500' : ''}
                        >
                          {dataset.status}
                        </Badge>
                        <Button size="sm" variant="ghost">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline">
                <FileUp className="h-4 w-4 mr-2" />
                Import Dataset
              </Button>
              <Button>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Synthetic Data
              </Button>
            </div>
          </div>
        );
      case 'optimize':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-violet-500" />
                Hyperparameter Optimization
              </CardTitle>
              <CardDescription>Fine-tune model parameters for optimal performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <OptimizationCard title="Learning Rate" current="0.001" optimal="0.0008" improvement="+2.3%" />
                <OptimizationCard title="Batch Size" current="32" optimal="64" improvement="+1.8%" />
                <OptimizationCard title="Epochs" current="100" optimal="150" improvement="+3.1%" />
                <OptimizationCard title="Dropout Rate" current="0.3" optimal="0.25" improvement="+1.2%" />
                <OptimizationCard title="Weight Decay" current="0.01" optimal="0.005" improvement="+0.9%" />
                <OptimizationCard title="Hidden Units" current="256" optimal="512" improvement="+2.7%" />
              </div>
            </CardContent>
          </Card>
        );
      case 'analysis':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-violet-500" />
                Model Analysis Dashboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnalysisCard title="Feature Importance" description="Top contributing features to predictions" />
                <AnalysisCard title="Error Distribution" description="Prediction error patterns and outliers" />
                <AnalysisCard title="Confusion Matrix" description="Classification accuracy breakdown" />
                <AnalysisCard title="ROC Curves" description="Receiver operating characteristic analysis" />
              </div>
            </CardContent>
          </Card>
        );
      case 'performance':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-violet-500" />
                Performance Metrics
              </CardTitle>
              <CardDescription>Real-time model performance against clinical targets</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {performanceMetrics.map((metric) => (
                  <div key={metric.metric} className="p-4 rounded-lg border bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{metric.metric}</span>
                      <Badge variant="outline" className="bg-green-500/10 text-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        {metric.status}
                      </Badge>
                    </div>
                    <div className="text-2xl font-bold">{metric.value}</div>
                    <div className="text-xs text-muted-foreground">Target: {metric.target}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      case 'monitor':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gauge className="h-5 w-5 text-violet-500" />
                Real-Time Monitoring
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <MonitoringRow label="GPU Utilization" value={78} color="violet" />
                <MonitoringRow label="Memory Usage" value={65} color="blue" />
                <MonitoringRow label="Training Speed" value={92} color="green" />
                <MonitoringRow label="Data Pipeline" value={100} color="emerald" />
              </div>
            </CardContent>
          </Card>
        );
      case 'evaluate':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-violet-500" />
                Model Evaluation Suite
              </CardTitle>
              <CardDescription>Comprehensive validation against clinical benchmarks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <EvaluationCard title="Cross-Validation" score="94.2%" status="passed" />
                <EvaluationCard title="Hold-out Test" score="93.8%" status="passed" />
                <EvaluationCard title="Clinical Trial" score="91.5%" status="pending" />
                <EvaluationCard title="Real-World Validation" score="89.7%" status="in-progress" />
              </div>
            </CardContent>
          </Card>
        );
      case 'clinical-accuracy':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-violet-500" />
                Clinical Accuracy Benchmarks
              </CardTitle>
              <CardDescription>Model accuracy compared to laboratory gold standards</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <ClinicalAccuracyRow biomarker="Hemoglobin" accuracy={94.2} target={95} />
                <ClinicalAccuracyRow biomarker="HbA1c" accuracy={91.8} target={90} />
                <ClinicalAccuracyRow biomarker="Total Cholesterol" accuracy={88.5} target={85} />
                <ClinicalAccuracyRow biomarker="Blood Glucose" accuracy={93.1} target={90} />
                <ClinicalAccuracyRow biomarker="Bilirubin" accuracy={86.4} target={85} />
                <ClinicalAccuracyRow biomarker="SpO2" accuracy={96.4} target={95} />
              </div>
            </CardContent>
          </Card>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-background border-violet-200/50 dark:border-violet-800/50">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold text-foreground">Biomarker ML Training & Model Management</h2>
                </div>
                <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                  Enhanced ML training optimized for global population biomarker estimation across all vitals with focus on HT, Diabetes, and Low Hb conditions
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-300">
                <Zap className="h-3 w-3 mr-1" />
                PyTorch v4.1
              </Badge>
              <Badge className="bg-green-500 text-white">
                <Target className="h-3 w-3 mr-1" />
                95% Accuracy Target
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Panel Navigation */}
      <div className="space-y-3">
        {panelGroups.map((group, index) => renderPanelGroup(group, index))}
      </div>

      {/* Active Panel Content */}
      <div className="mt-6">
        {renderPanel()}
      </div>
    </div>
  );
}

// Sub-components

function MetricCardCompact({ label, value, icon: Icon, variant = 'default' }: {
  label: string;
  value: string;
  icon: React.ElementType;
  variant?: 'default' | 'green' | 'blue' | 'amber';
}) {
  const colors = {
    default: 'bg-muted text-muted-foreground',
    green: 'bg-green-500/10 text-green-600',
    blue: 'bg-blue-500/10 text-blue-600',
    amber: 'bg-amber-500/10 text-amber-600'
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${colors[variant]}`}>
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ModelStatusRow({ model }: { model: typeof trainingModels[0] }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors">
      <div className="flex items-center gap-3">
        {model.status === 'trained' && <CheckCircle className="h-4 w-4 text-green-600" />}
        {model.status === 'training' && <Play className="h-4 w-4 text-blue-600 animate-pulse" />}
        {model.status === 'queued' && <Clock className="h-4 w-4 text-muted-foreground" />}
        <div>
          <div className="font-medium text-sm">{model.name}</div>
          {model.lastTrained && (
            <div className="text-xs text-muted-foreground">Last trained: {model.lastTrained}</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        {model.status === 'training' && model.progress && (
          <div className="w-24">
            <Progress value={model.progress} className="h-2" />
            <span className="text-xs text-muted-foreground">{model.progress}%</span>
          </div>
        )}
        {model.accuracy && (
          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-200">
            {model.accuracy}% acc
          </Badge>
        )}
        <Badge 
          variant="outline"
          className={
            model.status === 'trained' ? 'bg-green-500/10 text-green-600' :
            model.status === 'training' ? 'bg-blue-500/10 text-blue-600' :
            'bg-muted'
          }
        >
          {model.status}
        </Badge>
      </div>
    </div>
  );
}

function OptimizationCard({ title, current, optimal, improvement }: {
  title: string;
  current: string;
  optimal: string;
  improvement: string;
}) {
  return (
    <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow">
      <div className="font-medium text-sm mb-2">{title}</div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Current: {current}</span>
        <span className="text-violet-600">Optimal: {optimal}</span>
      </div>
      <div className="mt-2 text-xs text-green-600 font-medium">{improvement} potential improvement</div>
    </div>
  );
}

function AnalysisCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow cursor-pointer">
      <div className="font-medium mb-1">{title}</div>
      <div className="text-sm text-muted-foreground">{description}</div>
      <Button size="sm" variant="ghost" className="mt-3">
        <Eye className="h-4 w-4 mr-2" />
        View Analysis
      </Button>
    </div>
  );
}

function MonitoringRow({ label, value, color }: { label: string; value: number; color: string }) {
  const colorClasses: Record<string, string> = {
    violet: 'bg-violet-500',
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    emerald: 'bg-emerald-500'
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div 
          className={`h-full rounded-full ${colorClasses[color] || 'bg-violet-500'}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function EvaluationCard({ title, score, status }: { title: string; score: string; status: string }) {
  const statusColors: Record<string, string> = {
    passed: 'bg-green-500/10 text-green-600',
    pending: 'bg-amber-500/10 text-amber-600',
    'in-progress': 'bg-blue-500/10 text-blue-600'
  };

  return (
    <div className="p-4 rounded-lg border bg-card">
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium">{title}</span>
        <Badge variant="outline" className={statusColors[status] || 'bg-muted'}>
          {status}
        </Badge>
      </div>
      <div className="text-3xl font-bold text-violet-600">{score}</div>
    </div>
  );
}

function ClinicalAccuracyRow({ biomarker, accuracy, target }: { biomarker: string; accuracy: number; target: number }) {
  const isAboveTarget = accuracy >= target;

  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
      <div className="font-medium">{biomarker}</div>
      <div className="flex items-center gap-4">
        <div className="w-32">
          <Progress value={accuracy} className="h-2" />
        </div>
        <Badge variant="outline" className={isAboveTarget ? 'bg-green-500/10 text-green-600' : 'bg-amber-500/10 text-amber-600'}>
          {accuracy}% / {target}%
        </Badge>
        {isAboveTarget ? (
          <CheckCircle className="h-4 w-4 text-green-600" />
        ) : (
          <Clock className="h-4 w-4 text-amber-600" />
        )}
      </div>
    </div>
  );
}
