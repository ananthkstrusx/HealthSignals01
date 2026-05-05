/**
 * VersionLockedAnalysisPanel Component
 * Shows version-locked analytical outputs with no adaptive behavior
 */

import { Lock, GitBranch, Clock, CheckCircle2, Shield, Hash } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { VersionLockedAnalysis } from '@/hooks/useCTMData';

interface VersionLockedAnalysisPanelProps {
  analyses: VersionLockedAnalysis[];
  className?: string;
}

export const VersionLockedAnalysisPanel = ({
  analyses,
  className,
}: VersionLockedAnalysisPanelProps) => {
  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-primary" />
            Version-Locked Analysis
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {analyses.length} record{analyses.length !== 1 ? 's' : ''}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Immutable analytical outputs with version tracking
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {analyses.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Lock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No locked analyses</p>
            <p className="text-xs">Analyses will be version-locked during trial observation</p>
          </div>
        ) : (
          <ScrollArea className="h-[280px]">
            <div className="space-y-3 pr-4">
              {analyses.map((analysis) => (
                <div 
                  key={analysis.id}
                  className="p-3 bg-muted/30 rounded-lg border border-border/30 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-amber-500" />
                      <span className="text-sm font-medium">{analysis.model_name}</span>
                    </div>
                    {analysis.no_adaptive_behavior_confirmed && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Badge variant="outline" className="text-xs text-emerald-600">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Static
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">No adaptive behavior confirmed</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-1">
                      <GitBranch className="h-3 w-3 text-muted-foreground" />
                      <span className="text-muted-foreground">Version:</span>
                      <span className="font-mono">{analysis.model_version}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-muted-foreground">Output:</span>
                      <span>{new Date(analysis.output_timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {analysis.model_hash && (
                    <div className="flex items-center gap-1 text-xs">
                      <Hash className="h-3 w-3 text-muted-foreground" />
                      <span className="text-muted-foreground">Hash:</span>
                      <span className="font-mono text-muted-foreground truncate max-w-[200px]">
                        {analysis.model_hash}
                      </span>
                    </div>
                  )}

                  {analysis.verification_signature && (
                    <div className="flex items-center gap-1 text-xs">
                      <Shield className="h-3 w-3 text-emerald-500" />
                      <span className="text-emerald-600">Verified</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <div className="flex items-start gap-2 p-2 bg-muted/30 rounded-lg mt-4">
          <Shield className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">No adaptive behavior.</strong> All outputs are version-locked with immutable timestamps.
            </p>
            <p className="text-xs text-muted-foreground">
              Model versions remain constant throughout observation periods.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default VersionLockedAnalysisPanel;
