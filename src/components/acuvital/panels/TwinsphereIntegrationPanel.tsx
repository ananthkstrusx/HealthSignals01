/**
 * AcuVital One - Twinsphere Digital Twin Integration Panel
 * 
 * Mobile-optimized, United Airlines themed UI for:
 * - Consent management
 * - Sync status
 * - Insights display
 * - Audit visibility
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Brain,
  Shield,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
  Eye,
  Trash2,
  Info,
  Activity,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import { useTwinsphereIntegration } from '@/hooks/acuvital/useTwinsphereIntegration';
import { useAuth } from '@/contexts/AuthContext';
import type { TwinsphereInsight } from '@/services/acuvital/twinsphereIntegration';
import type { PatientAuditSummary } from '@/services/acuvital/twinsphereAudit';

// =====================================================
// CONSENT TILE
// =====================================================

interface ConsentTileProps {
  isEnabled: boolean;
  consent: any;
  onEnable: () => void;
  onDisable: (reason: string) => void;
  onDelete: () => void;
  isLoading: boolean;
}

function ConsentTile({
  isEnabled,
  consent,
  onEnable,
  onDisable,
  onDelete,
  isLoading,
}: ConsentTileProps) {
  const [showDisableDialog, setShowDisableDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  return (
    <Card className={cn(
      "border-2 transition-all",
      isEnabled 
        ? "border-green-500/50 bg-gradient-to-br from-green-500/5 to-transparent" 
        : "border-muted"
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            Digital Twin
          </CardTitle>
          <Badge variant={isEnabled ? "default" : "secondary"}>
            {isEnabled ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Twinsphere integration for modeled health insights
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Consent Status</span>
          </div>
          {isEnabled ? (
            <div className="flex items-center gap-1.5 text-green-600">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">Enabled</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <XCircle className="h-4 w-4" />
              <span className="text-sm">Disabled</span>
            </div>
          )}
        </div>
        
        {/* Consent details */}
        {isEnabled && consent && (
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Categories:</span>
              <span className="font-medium text-foreground">
                {consent.allowedCategories?.join(', ') || 'All'}
              </span>
            </div>
            {consent.consentGrantedAt && (
              <div className="flex justify-between">
                <span>Granted:</span>
                <span className="font-medium text-foreground">
                  {formatDistanceToNow(new Date(consent.consentGrantedAt), { addSuffix: true })}
                </span>
              </div>
            )}
            {consent.consentExpiresAt && (
              <div className="flex justify-between">
                <span>Expires:</span>
                <span className="font-medium text-foreground">
                  {format(new Date(consent.consentExpiresAt), 'MMM d, yyyy')}
                </span>
              </div>
            )}
          </div>
        )}
        
        {/* Actions */}
        <div className="flex gap-2 pt-2">
          {!isEnabled ? (
            <Button 
              className="flex-1 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90"
              onClick={onEnable}
              disabled={isLoading}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Enable Digital Twin
            </Button>
          ) : (
            <>
              <Dialog open={showDisableDialog} onOpenChange={setShowDisableDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex-1">
                    Disable
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Disable Digital Twin?</DialogTitle>
                    <DialogDescription>
                      This will stop syncing your calibrated data to Twinsphere. 
                      Your existing data will be preserved.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowDisableDialog(false)}>
                      Cancel
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        onDisable('User requested disable');
                        setShowDisableDialog(false);
                      }}
                    >
                      Disable
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              
              <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-destructive">
                      <AlertTriangle className="h-5 w-5" />
                      Delete All Twin Data?
                    </DialogTitle>
                    <DialogDescription>
                      This will permanently delete all your Digital Twin data, including 
                      consent history, synced payloads, and generated insights. 
                      This action cannot be undone.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                      Cancel
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        onDelete();
                        setShowDeleteDialog(false);
                      }}
                    >
                      Delete Forever
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================================
// MATURITY INDICATOR
// =====================================================

interface MaturityIndicatorProps {
  level: number; // 0-1
  syncCount: number;
}

function MaturityIndicator({ level, syncCount }: MaturityIndicatorProps) {
  const percentage = Math.round(level * 100);
  const maturityLabel = 
    level < 0.2 ? 'Initializing' :
    level < 0.5 ? 'Learning' :
    level < 0.8 ? 'Stabilizing' :
    'Mature';
  
  return (
    <Card className="border-[hsl(var(--united-gold))]/30">
      <CardContent className="py-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[hsl(var(--united-gold))]" />
            <span className="text-sm font-medium">Model Maturity</span>
          </div>
          <Badge variant="outline" className="text-xs">
            {maturityLabel}
          </Badge>
        </div>
        <Progress value={percentage} className="h-2" />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>{percentage}% mature</span>
          <span>{syncCount} syncs</span>
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================================
// INSIGHT CARD
// =====================================================

interface InsightCardProps {
  insight: TwinsphereInsight;
}

function InsightCard({ insight }: InsightCardProps) {
  const confidenceColor = 
    insight.confidenceScore >= 0.8 ? 'text-green-600' :
    insight.confidenceScore >= 0.6 ? 'text-yellow-600' :
    'text-orange-600';
  
  return (
    <Card className="border-l-4 border-l-[hsl(var(--united-gold))]">
      <CardContent className="py-3">
        {/* Safety Label - Always visible (Prompt 7) */}
        <div className="flex items-center gap-1.5 mb-2">
          <Badge variant="secondary" className="text-[10px] bg-blue-100 text-blue-800">
            <Info className="h-3 w-3 mr-1" />
            Modeled Insight
          </Badge>
          <Badge variant="outline" className="text-[10px]">
            Advisory Only
          </Badge>
        </div>
        
        {/* Summary */}
        <p className="text-sm mb-2">{insight.summary}</p>
        
        {/* Metadata */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className={cn("flex items-center gap-1", confidenceColor)}>
            <Activity className="h-3 w-3" />
            {Math.round(insight.confidenceScore * 100)}% conf.
          </span>
          <span>
            Calibration: {Math.round(insight.calibrationDepth * 100)}%
          </span>
          <Badge variant="outline" className="text-[10px]">
            {insight.dataSufficiency}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================================
// AUDIT TIMELINE
// =====================================================

interface AuditTimelineProps {
  summaries: PatientAuditSummary[];
}

function AuditTimeline({ summaries }: AuditTimelineProps) {
  if (summaries.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground text-sm">
        No activity yet
      </div>
    );
  }
  
  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {summaries.map((summary, idx) => (
        <div key={idx} className="flex items-center gap-3 text-sm">
          <Clock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="truncate">{summary.description}</span>
          </div>
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {formatDistanceToNow(new Date(summary.timestamp), { addSuffix: true })}
          </span>
        </div>
      ))}
    </div>
  );
}

// =====================================================
// MAIN PANEL
// =====================================================

export function TwinsphereIntegrationPanel() {
  const { user } = useAuth();
  const {
    isLoading,
    isEnabled,
    consent,
    enableTwin,
    disableTwin,
    deleteTwin,
    insights,
    hasInsights,
    maturityLevel,
    auditSummaries,
    auditStats,
  } = useTwinsphereIntegration(user?.id);
  
  const handleEnable = () => {
    enableTwin({
      categories: ['vital', 'metabolic', 'derived', 'composite'],
      allowLongitudinalLearning: true,
      allowModeledInsights: true,
      allowAiInterpretation: true,
    });
  };
  
  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="py-8">
          <div className="h-6 bg-muted rounded w-1/3 mx-auto" />
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5 text-[hsl(var(--united-gold))]" />
        <h2 className="text-lg font-semibold text-[hsl(var(--united-navy))]">
          Twinsphere Integration
        </h2>
      </div>
      
      {/* Consent Tile */}
      <ConsentTile
        isEnabled={isEnabled}
        consent={consent}
        onEnable={handleEnable}
        onDisable={disableTwin}
        onDelete={deleteTwin}
        isLoading={isLoading}
      />
      
      {/* Only show these when enabled */}
      {isEnabled && (
        <>
          {/* Maturity Indicator */}
          <MaturityIndicator 
            level={maturityLevel} 
            syncCount={auditStats?.totalEvents ?? 0} 
          />
          
          {/* Insights Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[hsl(var(--united-gold))]" />
                Modeled Insights
              </CardTitle>
              <CardDescription className="text-xs">
                AI-generated, advisory-only interpretations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {hasInsights ? (
                insights.map((insight) => (
                  <InsightCard key={insight.id} insight={insight} />
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  <Info className="h-5 w-5 mx-auto mb-2" />
                  Insights will appear as your model matures
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Audit Timeline */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Eye className="h-4 w-4 text-muted-foreground" />
                Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AuditTimeline summaries={auditSummaries} />
            </CardContent>
          </Card>
        </>
      )}
      
      {/* Safety Notice - Always visible */}
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="flex gap-2">
          <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-800 dark:text-blue-300">
            <p className="font-medium mb-1">Digital Twin Safety</p>
            <p className="text-blue-600 dark:text-blue-400">
              All Twinsphere outputs are modeled, advisory-only, and non-diagnostic. 
              They never replace clinical judgment or trigger autonomous alerts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TwinsphereIntegrationPanel;
