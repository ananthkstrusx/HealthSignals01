import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Shield,
  Brain,
  Lock,
  Eye,
  FileCheck,
  Rocket,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Activity,
  Database,
  GitBranch,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ARCHITECTURE_COMPONENT_NAMES,
  ARCHITECTURE_SUMMARY,
  type DualLoopArchitectureState,
} from "../../types/dualLoopArchitecture";

interface DualLoopArchitecturePanelProps {
  className?: string;
  defaultExpanded?: boolean;
}

// Simulated architecture state for demonstration
const getArchitectureState = (): DualLoopArchitectureState => ({
  clinicalLoop: {
    status: 'active',
    activeModelVersions: [
      { modelId: 'vitals-v3', version: '3.2.1', frozenAt: new Date().toISOString(), validationHash: 'sha256:abc123', clinicallyValidated: true },
      { modelId: 'biomarker-v2', version: '2.8.0', frozenAt: new Date().toISOString(), validationHash: 'sha256:def456', clinicallyValidated: true },
    ],
    recentInferences: [],
    gatingEngineStatus: 'operational',
    lastInferenceTimestamp: new Date().toISOString(),
  },
  shadowLoop: {
    status: 'idle',
    isNonClinical: true,
    recentArtifacts: [],
    pendingPromotions: [],
    lastProcessingTimestamp: new Date(Date.now() - 3600000).toISOString(),
  },
  isolationGuard: {
    status: 'enforced',
    recentViolationAttempts: [],
    lastCheckTimestamp: new Date().toISOString(),
  },
  compliance: {
    isCompliant: true,
    lastAuditTimestamp: new Date().toISOString(),
    undocumentedChanges: 0,
    silentDriftDetected: false,
    crossLoopContamination: false,
    violations: [],
  },
  systemHealth: 'healthy',
  lastUpdated: new Date().toISOString(),
});

interface ComponentCardProps {
  name: string;
  icon: React.ElementType;
  status: 'active' | 'operational' | 'idle' | 'enforced' | 'compliant';
  loop: 'A' | 'B' | 'guard';
  responsibilities: string[];
  constraints: string[];
  isExpanded?: boolean;
}

function ComponentCard({ name, icon: Icon, status, loop, responsibilities, constraints, isExpanded }: ComponentCardProps) {
  const [expanded, setExpanded] = useState(isExpanded ?? false);
  
  const loopColors = {
    A: 'from-teal-500/10 to-cyan-500/10 border-teal-500/20',
    B: 'from-violet-500/10 to-purple-500/10 border-violet-500/20',
    guard: 'from-amber-500/10 to-orange-500/10 border-amber-500/20',
  };
  
  const loopLabels = {
    A: 'Clinical Loop',
    B: 'Shadow Loop',
    guard: 'Isolation Guard',
  };
  
  const statusColors = {
    active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    operational: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    idle: 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
    enforced: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    compliant: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  };

  return (
    <Card className={cn(
      "rounded-xl border bg-gradient-to-br transition-all duration-200",
      loopColors[loop],
      expanded && "ring-1 ring-primary/20"
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={cn(
              "p-2 rounded-lg",
              loop === 'A' ? "bg-teal-500/10" : loop === 'B' ? "bg-violet-500/10" : "bg-amber-500/10"
            )}>
              <Icon className={cn(
                "h-4 w-4",
                loop === 'A' ? "text-teal-600 dark:text-teal-400" : 
                loop === 'B' ? "text-violet-600 dark:text-violet-400" : 
                "text-amber-600 dark:text-amber-400"
              )} />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold break-words">{name}</CardTitle>
              <p className="text-[10px] text-muted-foreground">{loopLabels[loop]}</p>
            </div>
          </div>
          <Badge variant="secondary" className={cn("text-[10px] shrink-0", statusColors[status])}>
            {status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-between h-7 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => setExpanded(!expanded)}
        >
          <span>{expanded ? 'Hide details' : 'Show details'}</span>
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </Button>
        
        {expanded && (
          <div className="mt-3 space-y-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
            <div>
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
                Responsibilities
              </p>
              <ul className="space-y-1">
                {responsibilities.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-foreground/80">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="break-words">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            <Separator className="opacity-50" />
            
            <div>
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
                Strict Constraints
              </p>
              <ul className="space-y-1">
                {constraints.map((c, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-foreground/80">
                    <XCircle className="h-3 w-3 text-rose-500 mt-0.5 shrink-0" />
                    <span className="break-words">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DualLoopArchitecturePanel({ className, defaultExpanded = false }: DualLoopArchitecturePanelProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const state = getArchitectureState();

  const components = [
    {
      name: ARCHITECTURE_COMPONENT_NAMES.CLINICAL_TWIN,
      icon: Brain,
      status: state.clinicalLoop.status as 'active',
      loop: 'A' as const,
      responsibilities: [
        'Generate patient-facing vitals and biomarker estimates',
        'Maintain patient-specific baseline and longitudinal state',
        'Enforce physiological constraints and consistency gating',
        'Output confidence scores with every parameter',
      ],
      constraints: [
        'Use ONLY locked, versioned ML models',
        'NEVER retrain or adapt ML models',
        'NEVER consume outputs from Shadow Learning',
        'NEVER change inference behavior based on historical outcomes',
      ],
    },
    {
      name: ARCHITECTURE_COMPONENT_NAMES.GATING_ENGINE,
      icon: Shield,
      status: state.clinicalLoop.gatingEngineStatus as 'operational',
      loop: 'A' as const,
      responsibilities: [
        'Validate intra-scan consistency',
        'Validate inter-scan plausibility',
        'Enforce cross-parameter coherence',
        'Block or downgrade implausible outputs',
      ],
      constraints: [
        'Do NOT correct violated parameters',
        'Do NOT hallucinate values',
        'Deterministic and rule-driven only',
        'No ML adaptation allowed',
      ],
    },
    {
      name: ARCHITECTURE_COMPONENT_NAMES.SHADOW_LEARNING,
      icon: Database,
      status: state.shadowLoop.status as 'idle',
      loop: 'B' as const,
      responsibilities: [
        'Improve future ML models',
        'Improve feature representations',
        'Improve constraint hypotheses',
        'Perform cohort analysis',
      ],
      constraints: [
        'NEVER influence live inference',
        'NEVER modify production parameters',
        'NEVER trigger deployment actions',
        'NEVER access patient identity',
      ],
    },
    {
      name: ARCHITECTURE_COMPONENT_NAMES.ARTIFACT_GENERATOR,
      icon: FileCheck,
      status: 'idle' as const,
      loop: 'B' as const,
      responsibilities: [
        'Generate feature importance reports',
        'Create error distributions',
        'Produce bias and fairness analyses',
        'Document signal robustness metrics',
      ],
      constraints: [
        'Artifacts are advisory only',
        'Artifacts cannot be auto-applied',
        'Must be versioned and traceable',
        'Stored for regulatory audit',
      ],
    },
    {
      name: ARCHITECTURE_COMPONENT_NAMES.PROMOTION_ORCHESTRATOR,
      icon: Rocket,
      status: 'operational' as const,
      loop: 'B' as const,
      responsibilities: [
        'Govern model promotion to production',
        'Enforce offline evaluation requirement',
        'Require clinical validation',
        'Maintain emergency rollback',
      ],
      constraints: [
        'Models must pass offline AND clinical validation',
        'Every model must be versioned and frozen',
        'Rollout must be explicit and logged',
        'No automatic shadow model replacement',
      ],
    },
    {
      name: ARCHITECTURE_COMPONENT_NAMES.AUDIT_GUARD,
      icon: Eye,
      status: state.compliance.isCompliant ? 'compliant' as const : 'operational' as const,
      loop: 'guard' as const,
      responsibilities: [
        'Log every model version used',
        'Log every gating decision',
        'Log confidence calculations',
        'Log deployment events',
      ],
      constraints: [
        'Prevent undocumented model changes',
        'Prevent silent behavior drift',
        'Prevent cross-loop data contamination',
        'All logs must be immutable',
      ],
    },
  ];

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header with Summary */}
      <Card className="rounded-xl border border-primary/10 bg-gradient-to-br from-primary/5 via-background to-background">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-primary/10 shrink-0">
                <Layers className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-sm">Dual-Loop Digital Twin Architecture</h3>
                <p className="text-xs text-muted-foreground mt-0.5 break-words">
                  {ARCHITECTURE_SUMMARY}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
          
          {/* Loop Status Indicators */}
          <div className="flex flex-wrap gap-2 mt-3">
            <Badge variant="outline" className="bg-teal-500/10 border-teal-500/20 text-teal-600 dark:text-teal-400 text-[10px]">
              <Activity className="h-3 w-3 mr-1" />
              Loop A: Clinical • {state.clinicalLoop.status}
            </Badge>
            <Badge variant="outline" className="bg-violet-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400 text-[10px]">
              <Database className="h-3 w-3 mr-1" />
              Loop B: Shadow • {state.shadowLoop.status}
            </Badge>
            <Badge variant="outline" className={cn(
              "text-[10px]",
              state.isolationGuard.status === 'enforced' 
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
            )}>
              <Lock className="h-3 w-3 mr-1" />
              Isolation: {state.isolationGuard.status}
            </Badge>
          </div>
          
          {/* Critical Isolation Notice */}
          <div className="mt-3 p-2 rounded-lg bg-amber-500/5 border border-amber-500/10">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-[11px] text-muted-foreground break-words">
                <span className="font-medium text-foreground">Hard Isolation Enforced:</span>{' '}
                No shared memory, runtime variables, model references, or bidirectional calls between loops. Learning WILL NOT influence live inference. Inference WILL NOT trigger learning updates.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expandable Component Grid */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in-0 slide-in-from-top-4 duration-300">
          {components.map((component) => (
            <ComponentCard key={component.name} {...component} />
          ))}
        </div>
      )}

      {/* Deployment Flow Diagram (when expanded) */}
      {isExpanded && (
        <Card className="rounded-xl border border-slate-200/50 dark:border-slate-700/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              Model Promotion Flow
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="outline" className="bg-violet-500/10 border-violet-500/20">
                Shadow Learning
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="bg-slate-500/10 border-slate-500/20">
                Offline Evaluation
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="bg-blue-500/10 border-blue-500/20">
                Clinical Validation
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="bg-amber-500/10 border-amber-500/20">
                Versioned Release
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/20">
                Production
              </Badge>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              Emergency rollback must always be available. No shadow model can replace a production model automatically.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
