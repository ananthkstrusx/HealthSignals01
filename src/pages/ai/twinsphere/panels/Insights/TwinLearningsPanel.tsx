/**
 * Twin Learnings Panel - Non-Clinical Longitudinal Intelligence
 * 
 * Displays PLLM learning artifacts with confidence scores, category filtering,
 * and evidence summaries. Always shows governance disclaimer.
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Brain,
  Lightbulb,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Filter,
  Sparkles,
  Clock,
  TrendingUp,
  ShieldAlert,
  Beaker,
  Dna,
  Activity,
  Pill,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePLLM } from "../../hooks/usePLLM";
import { 
  PLLM_GOVERNANCE_DISCLAIMER,
  type PLLMArtifact,
  type PLLMArtifactType 
} from "../../types/pllmTypes";
import { format } from "date-fns";

interface TwinLearningsPanelProps {
  twinId: string | null;
  className?: string;
}

const ARTIFACT_TYPE_CONFIG: Record<PLLMArtifactType, { icon: typeof Brain; color: string; label: string }> = {
  genomic: { icon: Dna, color: 'text-violet-500', label: 'Genomic' },
  diagnostic: { icon: Beaker, color: 'text-blue-500', label: 'Diagnostic' },
  cancer: { icon: ShieldAlert, color: 'text-red-500', label: 'Cancer' },
  therapy: { icon: Pill, color: 'text-emerald-500', label: 'Therapy' },
  cross_domain: { icon: Layers, color: 'text-amber-500', label: 'Cross-Domain' },
  temporal: { icon: Clock, color: 'text-cyan-500', label: 'Temporal' },
  behavioral: { icon: Activity, color: 'text-pink-500', label: 'Behavioral' },
};

const STABILITY_COLORS = {
  low: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  medium: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  high: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
};

function ArtifactCard({ artifact }: { artifact: PLLMArtifact }) {
  const [expanded, setExpanded] = useState(false);
  const config = ARTIFACT_TYPE_CONFIG[artifact.artifactType];
  const Icon = config.icon;

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className={cn("p-1.5 rounded-md bg-muted", config.color)}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{artifact.category}</p>
              <p className="text-[10px] text-muted-foreground">
                {format(new Date(artifact.createdAt), 'MMM d, yyyy')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="outline" className={cn("text-[10px]", STABILITY_COLORS[artifact.stabilityLevel])}>
              {artifact.stabilityLevel}
            </Badge>
            <Badge variant="secondary" className="text-[10px]">
              {Math.round(artifact.confidenceScore * 100)}%
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <p className="text-sm text-muted-foreground">{artifact.description}</p>
        
        {artifact.evidenceSummary && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="mt-2 h-7 text-xs w-full justify-between"
          >
            <span>Evidence Details</span>
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
        )}

        {expanded && artifact.evidenceSummary && (
          <div className="mt-2 p-2 rounded-md bg-muted/50 text-xs text-muted-foreground">
            {artifact.evidenceSummary}
            {artifact.timeWindow && (
              <p className="mt-1 text-[10px]">
                Time window: {format(new Date(artifact.timeWindow.start), 'MMM d')} - {format(new Date(artifact.timeWindow.end), 'MMM d, yyyy')}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center gap-1 mt-2">
          <Badge variant="outline" className="text-[9px] bg-violet-500/5 border-violet-500/20 text-violet-600 dark:text-violet-400">
            {config.label}
          </Badge>
          <Badge variant="outline" className="text-[9px] bg-slate-500/5">
            v{artifact.modelVersion}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

export function TwinLearningsPanel({ twinId, className }: TwinLearningsPanelProps) {
  const [selectedType, setSelectedType] = useState<PLLMArtifactType | 'all'>('all');
  const [showHighConfidenceOnly, setShowHighConfidenceOnly] = useState(false);
  
  const { 
    artifacts, 
    isLoading, 
    totalArtifactsCount,
    getArtifactsByType,
    getHighConfidenceArtifacts,
  } = usePLLM(twinId);

  const filteredArtifacts = selectedType === 'all' 
    ? (showHighConfidenceOnly ? getHighConfidenceArtifacts(0.7) : artifacts)
    : getArtifactsByType(selectedType).filter(a => !showHighConfidenceOnly || a.confidenceScore >= 0.7);

  const artifactTypes = [...new Set(artifacts.map(a => a.artifactType))];

  return (
    <Card className={cn("border-violet-500/20 bg-gradient-to-br from-violet-500/5 to-transparent", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-violet-500/10">
              <Brain className="h-4 w-4 text-violet-500" />
            </div>
            Twin Intelligence & Longitudinal Learning
          </CardTitle>
          <Badge variant="outline" className="text-[10px] bg-violet-500/10 border-violet-500/30">
            {totalArtifactsCount} Learnings
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Governance Disclaimer */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            {PLLM_GOVERNANCE_DISCLAIMER}
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Filter className="h-3 w-3" />
            <span>Filter:</span>
          </div>
          <Button
            variant={selectedType === 'all' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setSelectedType('all')}
            className="h-6 text-[10px]"
          >
            All
          </Button>
          {artifactTypes.map(type => {
            const config = ARTIFACT_TYPE_CONFIG[type];
            return (
              <Button
                key={type}
                variant={selectedType === type ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setSelectedType(type)}
                className="h-6 text-[10px]"
              >
                {config.label}
              </Button>
            );
          })}
          <Separator orientation="vertical" className="h-4" />
          <Button
            variant={showHighConfidenceOnly ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setShowHighConfidenceOnly(!showHighConfidenceOnly)}
            className="h-6 text-[10px]"
          >
            <Sparkles className="h-3 w-3 mr-1" />
            High Confidence
          </Button>
        </div>

        {/* Artifacts Grid */}
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Loading longitudinal learnings...
          </div>
        ) : filteredArtifacts.length === 0 ? (
          <div className="text-center py-8">
            <Lightbulb className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              {twinId ? 'No learning artifacts discovered yet.' : 'Select a patient to view learnings.'}
            </p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              The PLLM system will accumulate insights over time.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredArtifacts.slice(0, 6).map(artifact => (
              <ArtifactCard key={artifact.id} artifact={artifact} />
            ))}
          </div>
        )}

        {filteredArtifacts.length > 6 && (
          <div className="text-center pt-2">
            <Button variant="ghost" size="sm" className="text-xs">
              View all {filteredArtifacts.length} learnings
              <TrendingUp className="h-3 w-3 ml-1" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
