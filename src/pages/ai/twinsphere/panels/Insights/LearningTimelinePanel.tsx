/**
 * Learning Timeline Panel - Chronological View of PLLM Activity
 * 
 * Displays a unified timeline of learning artifacts and hypotheses
 * with filtering by category and confidence threshold.
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Clock,
  History,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Brain,
  Sparkles,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePLLMTimeline } from "../../hooks/usePLLM";
import { 
  PLLM_GOVERNANCE_DISCLAIMER,
  type PLLMArtifact,
  type PLLMHypothesis 
} from "../../types/pllmTypes";
import { format, formatDistanceToNow } from "date-fns";

interface LearningTimelinePanelProps {
  twinId: string | null;
  className?: string;
}

interface TimelineItemProps {
  item: {
    id: string;
    type: 'artifact' | 'hypothesis';
    item: PLLMArtifact | PLLMHypothesis;
    timestamp: string;
    category: string;
    confidence: number;
    stability: string;
  };
}

function TimelineItem({ item }: TimelineItemProps) {
  const [expanded, setExpanded] = useState(false);
  const isArtifact = item.type === 'artifact';
  const artifact = isArtifact ? (item.item as PLLMArtifact) : null;
  const hypothesis = !isArtifact ? (item.item as PLLMHypothesis) : null;

  return (
    <div className="relative pl-6 pb-4 last:pb-0">
      {/* Timeline line */}
      <div className="absolute left-2 top-2 bottom-0 w-px bg-border last:hidden" />
      
      {/* Timeline dot */}
      <div className={cn(
        "absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 bg-background",
        isArtifact ? "border-violet-500" : "border-amber-500"
      )}>
        <div className={cn(
          "absolute inset-1 rounded-full",
          isArtifact ? "bg-violet-500" : "bg-amber-500"
        )} />
      </div>

      {/* Content */}
      <div className="border rounded-lg p-3 bg-card/50 hover:bg-card/80 transition-colors">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            {isArtifact ? (
              <Brain className="h-3.5 w-3.5 text-violet-500 shrink-0" />
            ) : (
              <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            )}
            <span className="text-xs font-medium truncate">
              {isArtifact ? 'Learning Artifact' : 'Hypothesis'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Badge variant="outline" className="text-[9px]">
              {Math.round(item.confidence * 100)}%
            </Badge>
            <Badge variant="secondary" className="text-[9px] capitalize">
              {item.stability}
            </Badge>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-2">
          {artifact?.description || hypothesis?.hypothesisText}
        </p>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span title={format(new Date(item.timestamp), 'PPpp')}>
              {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
            </span>
          </div>
          <Badge variant="outline" className="text-[9px] capitalize">
            {item.category.replace(/_/g, ' ')}
          </Badge>
        </div>

        {(artifact?.evidenceSummary || hypothesis?.supportingEvidence.length) && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="mt-2 h-6 text-[10px] w-full justify-between px-2"
            >
              <span className="flex items-center gap-1">
                <Eye className="h-3 w-3" />
                View Details
              </span>
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>

            {expanded && (
              <div className="mt-2 p-2 rounded bg-muted/50 text-xs text-muted-foreground space-y-1">
                {artifact?.evidenceSummary && <p>{artifact.evidenceSummary}</p>}
                {hypothesis?.supportingEvidence.length > 0 && (
                  <p>Supporting evidence: {hypothesis.supportingEvidence.length} items</p>
                )}
                {artifact?.timeWindow && (
                  <p className="text-[10px]">
                    Time window: {format(new Date(artifact.timeWindow.start), 'MMM d')} - {format(new Date(artifact.timeWindow.end), 'MMM d, yyyy')}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function LearningTimelinePanel({ twinId, className }: LearningTimelinePanelProps) {
  const [confidenceThreshold, setConfidenceThreshold] = useState(0);
  const [showType, setShowType] = useState<'all' | 'artifact' | 'hypothesis'>('all');
  
  const { timeline, isLoading, totalItems } = usePLLMTimeline(twinId);

  const filteredTimeline = timeline.filter(item => {
    if (item.confidence < confidenceThreshold) return false;
    if (showType !== 'all' && item.type !== showType) return false;
    return true;
  });

  return (
    <Card className={cn("border-primary/20 bg-gradient-to-br from-primary/5 to-transparent", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <History className="h-4 w-4 text-primary" />
            </div>
            Learning Timeline
          </CardTitle>
          <Badge variant="outline" className="text-[10px]">
            {totalItems} Events
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="space-y-3 p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            <Button
              variant={showType === 'all' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowType('all')}
              className="h-6 text-[10px]"
            >
              All
            </Button>
            <Button
              variant={showType === 'artifact' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowType('artifact')}
              className="h-6 text-[10px]"
            >
              <Brain className="h-3 w-3 mr-1" />
              Artifacts
            </Button>
            <Button
              variant={showType === 'hypothesis' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowType('hypothesis')}
              className="h-6 text-[10px]"
            >
              <Lightbulb className="h-3 w-3 mr-1" />
              Hypotheses
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Sparkles className="h-3 w-3" />
              <span>Min Confidence:</span>
            </div>
            <Slider
              value={[confidenceThreshold * 100]}
              onValueChange={([v]) => setConfidenceThreshold(v / 100)}
              max={100}
              step={10}
              className="flex-1 max-w-32"
            />
            <span className="text-xs font-medium w-10">
              {Math.round(confidenceThreshold * 100)}%
            </span>
          </div>
        </div>

        {/* Timeline */}
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Loading timeline...
          </div>
        ) : filteredTimeline.length === 0 ? (
          <div className="text-center py-8">
            <History className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              {twinId ? 'No timeline events yet.' : 'Select a patient to view timeline.'}
            </p>
          </div>
        ) : (
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {filteredTimeline.slice(0, 10).map(item => (
              <TimelineItem key={item.id} item={item} />
            ))}
          </div>
        )}

        {filteredTimeline.length > 10 && (
          <div className="text-center pt-2">
            <Button variant="ghost" size="sm" className="text-xs">
              View all {filteredTimeline.length} events
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
