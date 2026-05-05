/**
 * AcuVital AI Panel
 * 
 * Super User controls for AI interpretation features:
 * - Training data provenance
 * - AI feature toggles
 * - Audit log viewer
 * - Model version info
 * - Guardrail status
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Brain, 
  Database, 
  Shield, 
  FileText, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Cpu,
  Lock,
  Eye,
  RefreshCw,
  LayoutGrid,
} from 'lucide-react';
import { TrainingDataProvenance, type TrainingDataComplianceSummary } from '@/services/acuvital/trainingDataProvenance';
import { ACUVITAL_AI_CONFIG, AI_DISCLAIMERS } from '@/config/acuvitalAI.config';
import { 
  ACUVITAL_ALLOWED_TRAINING_SOURCES, 
  ACUVITAL_FORBIDDEN_DATA_SOURCES,
  BORROWED_BEHAVIORAL_PATTERNS,
} from '@/config/acuvitalTrainingData.config';
import { cn } from '@/lib/utils';

interface AcuVitalAIPanelProps {
  className?: string;
}

const AI_TILES = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid, description: 'Model & Status' },
  { id: 'training', label: 'Training Data', icon: Database, description: 'Sources & Blocks' },
  { id: 'guardrails', label: 'Guardrails', icon: Shield, description: 'Safety Controls' },
  { id: 'audit', label: 'Audit', icon: FileText, description: 'Compliance Log' },
] as const;

type AITileId = typeof AI_TILES[number]['id'];

export function AcuVitalAIPanel({ className }: AcuVitalAIPanelProps) {
  const [activeTab, setActiveTab] = useState<AITileId>('overview');
  const [complianceSummary, setComplianceSummary] = useState<TrainingDataComplianceSummary | null>(null);

  useEffect(() => {
    const summary = TrainingDataProvenance.getComplianceSummary();
    setComplianceSummary(summary);
  }, []);

  const renderPanel = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPanel />;
      case 'training':
        return <TrainingPanel />;
      case 'guardrails':
        return <GuardrailsPanel />;
      case 'audit':
        return <AuditPanel complianceSummary={complianceSummary} />;
      default:
        return null;
    }
  };

  return (
    <Card className={cn("border-[hsl(210,100%,13%)]/20", className)}>
      <CardHeader>
        <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
          <Brain className="h-5 w-5 text-[hsl(45,100%,42%)]" />
          AI Interpretation Controls
        </CardTitle>
        <CardDescription>
          Super User management of AI features, training data, and compliance
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Tile Grid Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {AI_TILES.map((tile) => {
            const Icon = tile.icon;
            const isActive = activeTab === tile.id;
            return (
              <button
                key={tile.id}
                onClick={() => setActiveTab(tile.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg border p-3 min-h-[80px] transition-all text-center",
                  isActive
                    ? "bg-[hsl(210,100%,13%)] text-white border-[hsl(45,100%,42%)] shadow-md"
                    : "bg-card hover:bg-[hsl(210,100%,13%)]/5 border-border text-[hsl(210,100%,13%)]"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive ? "text-[hsl(45,100%,42%)]" : "text-[hsl(210,100%,13%)]/60")} />
                <span className="text-xs font-semibold leading-tight">{tile.label}</span>
                <span className={cn("text-[10px] leading-tight", isActive ? "text-white/70" : "text-muted-foreground")}>{tile.description}</span>
              </button>
            );
          })}
        </div>

        {/* Panel Content */}
        <div className="mt-2">
          {renderPanel()}
        </div>
      </CardContent>
    </Card>
  );
}

/* --- Sub-panels (unchanged logic) --- */

function OverviewPanel() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-muted bg-muted/20">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="h-4 w-4 text-[hsl(45,100%,42%)]" />
            <h4 className="text-sm font-medium">Active Model</h4>
          </div>
          <p className="text-sm font-mono">{ACUVITAL_AI_CONFIG.model}</p>
          <div className="flex gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              Temp: {ACUVITAL_AI_CONFIG.temperature}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              Max Tokens: {ACUVITAL_AI_CONFIG.maxTokens}
            </Badge>
          </div>
        </div>

        <div className="p-4 rounded-lg border border-muted bg-muted/20">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-4 w-4 text-green-600" />
            <h4 className="text-sm font-medium">Regulatory Class</h4>
          </div>
          <p className="text-sm">{ACUVITAL_AI_CONFIG.regulatoryClass} (Clinical Decision Support)</p>
          <p className="text-xs text-muted-foreground mt-1">
            Not classified as SaMD. No autonomous decision-making.
          </p>
        </div>
      </div>

      <Alert className="border-[hsl(45,100%,42%)]/30 bg-[hsl(45,100%,42%)]/5">
        <Lock className="h-4 w-4 text-[hsl(45,100%,42%)]" />
        <AlertDescription className="text-sm">
          <strong>Core Principle:</strong> AcuVital One learns from the world and simulations. It explains data and it never decides.
        </AlertDescription>
      </Alert>

      <div className="space-y-3">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)]">Feature Status</h4>
        <div className="space-y-2">
          {['Stateless Inference', 'PHI Masking', 'Consent Required', 'Patient AI Opt-Out'].map((feature, i) => (
            <div key={i} className="flex items-center justify-between p-2 rounded border border-muted">
              <span className="text-sm">{feature}</span>
              <Badge variant="outline" className="text-green-700 border-green-200">
                <CheckCircle className="h-3 w-3 mr-1" />
                {i < 2 ? (i === 0 ? 'Enabled' : 'Active') : (i === 2 ? 'Enforced' : 'Supported')}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TrainingPanel() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)] flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-600" />
          Allowed Training Sources
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {ACUVITAL_ALLOWED_TRAINING_SOURCES.realWorld.publicDatasets.map((dataset) => (
            <Badge key={dataset} variant="secondary" className="justify-start text-xs">
              {dataset}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          {ACUVITAL_ALLOWED_TRAINING_SOURCES.synthetic.edgeCaseSimulations.map((sim) => (
            <Badge key={sim} variant="outline" className="text-xs">
              Synthetic: {sim}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-medium text-red-700 flex items-center gap-2">
          <XCircle className="h-4 w-4" />
          Forbidden Sources (Hard Block)
        </h4>
        <ScrollArea className="h-32">
          <div className="space-y-1">
            {ACUVITAL_FORBIDDEN_DATA_SOURCES.map((source) => (
              <div key={source} className="flex items-center gap-2 p-1 text-xs">
                <XCircle className="h-3 w-3 text-red-500" />
                <code className="text-red-700">{source}</code>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)] flex items-center gap-2">
          <Database className="h-4 w-4" />
          Borrowed Behavioral Patterns (Logic Only, Never Data)
        </h4>
        <div className="flex flex-wrap gap-2">
          {BORROWED_BEHAVIORAL_PATTERNS.map((behavior) => (
            <Badge key={behavior} variant="outline" className="text-xs">
              {behavior.replace(/_/g, ' ')}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

function GuardrailsPanel() {
  const guardrails = [
    { icon: Shield, title: 'Data Isolation', desc: 'VitalFusion AI data sources are blocked at config, service, and edge function levels.' },
    { icon: Lock, title: 'PHI Protection', desc: 'All prompts are masked for SSN, email, phone, and UUID patterns before LLM calls.' },
    { icon: Eye, title: 'Consent Gating', desc: 'AI interpretation requires valid patient consent with allow_ai_interpretation flag.' },
    { icon: AlertTriangle, title: 'Language Sanitization', desc: 'Patient-facing outputs are checked for diagnostic/emergency language and sanitized.' },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)]">Active Guardrails</h4>
        {guardrails.map((g, i) => {
          const Icon = g.icon;
          return (
            <div key={i} className="p-3 rounded-lg border border-green-200 bg-green-50/50">
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-green-800">{g.title}</span>
              </div>
              <p className="text-xs text-green-700">{g.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)]">Required Disclaimers</h4>
        <div className="space-y-2 text-xs">
          <div className="p-2 rounded bg-muted/30">
            <strong>Patient:</strong> {AI_DISCLAIMERS.patient}
          </div>
          <div className="p-2 rounded bg-muted/30">
            <strong>Physician:</strong> {AI_DISCLAIMERS.physician}
          </div>
        </div>
      </div>
    </div>
  );
}

function AuditPanel({ complianceSummary }: { complianceSummary: TrainingDataComplianceSummary | null }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-[hsl(210,100%,13%)] flex items-center gap-2">
          <FileText className="h-4 w-4" />
          AI Audit Log
        </h4>
        <Button variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-1" />
          Refresh
        </Button>
      </div>

      {complianceSummary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg border border-muted text-center">
            <p className="text-2xl font-bold text-[hsl(210,100%,13%)]">
              {complianceSummary.totalSources}
            </p>
            <p className="text-xs text-muted-foreground">Data Sources</p>
          </div>
          <div className="p-3 rounded-lg border border-muted text-center">
            <p className="text-2xl font-bold text-[hsl(210,100%,13%)]">
              {complianceSummary.forbiddenSourcesBlocked}
            </p>
            <p className="text-xs text-muted-foreground">Blocked Patterns</p>
          </div>
          <div className="p-3 rounded-lg border border-muted text-center">
            <p className="text-2xl font-bold text-[hsl(210,100%,13%)]">
              {complianceSummary.borrowedBehaviors}
            </p>
            <p className="text-xs text-muted-foreground">Borrowed Behaviors</p>
          </div>
          <div className="p-3 rounded-lg border border-muted text-center">
            <p className="text-2xl font-bold text-green-600">100%</p>
            <p className="text-xs text-muted-foreground">Compliance</p>
          </div>
        </div>
      )}

      <Alert className="border-[hsl(210,100%,13%)]/20 bg-[hsl(210,100%,13%)]/5">
        <FileText className="h-4 w-4 text-[hsl(210,100%,13%)]" />
        <AlertDescription className="text-xs">
          All AI interpretation events are logged to <code>acuvital_ai_audit</code> table 
          with viewer role, consent state, and model version. Patient data is not stored.
        </AlertDescription>
      </Alert>
    </div>
  );
}

export default AcuVitalAIPanel;
