/**
 * Insight Moments Panel Component
 * Displays AI-generated clinical insights with severity indicators
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  AlertCircle, 
  AlertTriangle, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Info, 
  Lightbulb,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Clock,
  X
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

export interface InsightMoment {
  id: string;
  patientId: string;
  title: string;
  description: string;
  insightType: 'trend' | 'anomaly' | 'prediction' | 'recommendation' | 'correlation';
  supportingSignals: Array<{ parameter: string; value: any; trend: string }>;
  severity: 'info' | 'warning' | 'critical';
  recommendedAction: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  createdAt: string;
}

interface InsightMomentsPanelProps {
  patientId?: string;
  maxItems?: number;
  showAcknowledged?: boolean;
  onAcknowledge?: (insightId: string) => void;
  onDismiss?: (insightId: string) => void;
  compact?: boolean;
}

const getSeverityStyles = (severity: string) => {
  switch (severity) {
    case 'critical':
      return {
        badge: 'bg-destructive text-destructive-foreground',
        border: 'border-l-destructive',
        icon: AlertCircle,
        iconColor: 'text-destructive'
      };
    case 'warning':
      return {
        badge: 'bg-yellow-500 text-black',
        border: 'border-l-yellow-500',
        icon: AlertTriangle,
        iconColor: 'text-yellow-500'
      };
    default:
      return {
        badge: 'bg-blue-500 text-white',
        border: 'border-l-blue-500',
        icon: Info,
        iconColor: 'text-blue-500'
      };
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'trend': return TrendingUp;
    case 'anomaly': return AlertTriangle;
    case 'prediction': return Sparkles;
    case 'recommendation': return Lightbulb;
    case 'correlation': return TrendingDown;
    default: return Info;
  }
};

const InsightCard: React.FC<{
  insight: InsightMoment;
  onAcknowledge?: () => void;
  onDismiss?: () => void;
  compact?: boolean;
}> = ({ insight, onAcknowledge, onDismiss, compact }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const styles = getSeverityStyles(insight.severity);
  const TypeIcon = getTypeIcon(insight.insightType);
  const SeverityIcon = styles.icon;

  return (
    <Card className={cn(
      "border-l-4 transition-all duration-200",
      styles.border,
      insight.severity === 'critical' && !insight.acknowledged && "animate-pulse",
      insight.acknowledged && "opacity-60"
    )}>
      <CardContent className={cn("p-3", compact && "p-2")}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <SeverityIcon className={cn("h-5 w-5 flex-shrink-0 mt-0.5", styles.iconColor)} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-medium text-sm">{insight.title}</h4>
                <Badge className={cn("text-xs", styles.badge)}>
                  {insight.severity}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  <TypeIcon className="h-3 w-3 mr-1" />
                  {insight.insightType}
                </Badge>
              </div>
              {!compact && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {insight.description}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {!insight.acknowledged && onAcknowledge && (
              <Button 
                size="sm" 
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={onAcknowledge}
              >
                <Check className="h-4 w-4" />
              </Button>
            )}
            {onDismiss && (
              <Button 
                size="sm" 
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={onDismiss}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Expanded content */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t space-y-3">
            {compact && (
              <p className="text-sm text-muted-foreground">{insight.description}</p>
            )}
            
            {/* Supporting Signals */}
            {insight.supportingSignals.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Supporting Signals</p>
                <div className="flex flex-wrap gap-2">
                  {insight.supportingSignals.map((signal, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {signal.parameter}: {signal.value} 
                      {signal.trend && <span className="ml-1">({signal.trend})</span>}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended Action */}
            {insight.recommendedAction && (
              <div className="bg-muted/50 rounded p-2">
                <p className="text-xs font-medium text-muted-foreground mb-1">Recommended Action</p>
                <p className="text-sm">{insight.recommendedAction}</p>
              </div>
            )}

            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDistanceToNow(new Date(insight.createdAt), { addSuffix: true })}
              </div>
              {insight.acknowledged && (
                <span className="text-green-600">
                  ✓ Acknowledged {insight.acknowledgedAt && formatDistanceToNow(new Date(insight.acknowledgedAt), { addSuffix: true })}
                </span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const InsightMomentsPanel: React.FC<InsightMomentsPanelProps> = ({
  patientId,
  maxItems = 10,
  showAcknowledged = false,
  onAcknowledge,
  onDismiss,
  compact = false
}) => {
  const [insights, setInsights] = useState<InsightMoment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      setIsLoading(true);
      try {
        let query = (supabase.from('monitoring_insight_moments') as any)
          .select('*')
          .eq('dismissed', false)
          .order('created_at', { ascending: false })
          .limit(maxItems);

        // Filter by patient if provided
        if (patientId) {
          query = query.eq('patient_id', patientId);
        }

        if (!showAcknowledged) {
          query = query.eq('acknowledged', false);
        }

        const { data, error } = await query;

        if (error) throw error;

        setInsights((data || []).map((d: any) => ({
          id: d.id,
          patientId: d.patient_id,
          title: d.title,
          description: d.description || '',
          insightType: d.insight_type as any,
          supportingSignals: (d.supporting_signals as any[]) || [],
          severity: d.severity as any,
          recommendedAction: d.recommended_action || '',
          acknowledged: d.acknowledged || false,
          acknowledgedBy: d.acknowledged_by,
          acknowledgedAt: d.acknowledged_at,
          createdAt: d.created_at
        })));
      } catch (error) {
        console.error('Error fetching insights:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInsights();

    // Subscribe to realtime updates
    const channelName = patientId ? `insights-${patientId}` : 'insights-all';
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'monitoring_insight_moments',
          ...(patientId ? { filter: `patient_id=eq.${patientId}` } : {})
        },
        (payload) => {
          const newInsight = payload.new as any;
          setInsights(prev => [{
            id: newInsight.id,
            patientId: newInsight.patient_id,
            title: newInsight.title,
            description: newInsight.description || '',
            insightType: newInsight.insight_type,
            supportingSignals: newInsight.supporting_signals || [],
            severity: newInsight.severity,
            recommendedAction: newInsight.recommended_action || '',
            acknowledged: false,
            createdAt: newInsight.created_at
          }, ...prev].slice(0, maxItems));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [patientId, maxItems, showAcknowledged]);

  const handleAcknowledge = async (insightId: string) => {
    try {
      const { error } = await supabase
        .from('monitoring_insight_moments')
        .update({
          acknowledged: true,
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', insightId);

      if (error) throw error;

      setInsights(prev => prev.map(i => 
        i.id === insightId 
          ? { ...i, acknowledged: true, acknowledgedAt: new Date().toISOString() }
          : i
      ));

      onAcknowledge?.(insightId);
    } catch (error) {
      console.error('Error acknowledging insight:', error);
    }
  };

  const handleDismiss = async (insightId: string) => {
    try {
      const { error } = await supabase
        .from('monitoring_insight_moments')
        .update({ dismissed: true })
        .eq('id', insightId);

      if (error) throw error;

      setInsights(prev => prev.filter(i => i.id !== insightId));
      onDismiss?.(insightId);
    } catch (error) {
      console.error('Error dismissing insight:', error);
    }
  };

  const criticalCount = insights.filter(i => i.severity === 'critical' && !i.acknowledged).length;
  const warningCount = insights.filter(i => i.severity === 'warning' && !i.acknowledged).length;

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Insight Moments
          </CardTitle>
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <Badge className="bg-destructive text-destructive-foreground">
                {criticalCount} Critical
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge className="bg-yellow-500 text-black">
                {warningCount} Warning
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded animate-pulse" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Sparkles className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No active insights</p>
            <p className="text-sm mt-1">AI insights will appear here as patterns are detected</p>
          </div>
        ) : (
          <ScrollArea className={cn("pr-2", compact ? "h-[300px]" : "h-[400px]")}>
            <div className="space-y-3">
              {insights.map((insight) => (
                <InsightCard
                  key={insight.id}
                  insight={insight}
                  onAcknowledge={() => handleAcknowledge(insight.id)}
                  onDismiss={() => handleDismiss(insight.id)}
                  compact={compact}
                />
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default InsightMomentsPanel;
