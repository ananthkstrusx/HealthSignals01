/**
 * Calibration Sync Panel
 * 
 * Super User panel for managing unified calibration anchors.
 * Allows manual reconciliation, viewing anchor sources, and audit.
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Target, RefreshCw, Clock, CheckCircle, AlertCircle, 
  Database, FileText, Activity, Droplets, Zap, FlaskConical
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { formatSourceType, formatSourceDate } from '@/services/acuvital/unifiedAnchorReconciler';
import { RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  vital: Activity,
  metabolic: Droplets,
  electrolyte: Zap,
  renal: FlaskConical,
  composite: Target,
};

const CATEGORY_LABELS: Record<string, string> = {
  vital: 'Vital Signs',
  metabolic: 'Metabolic',
  electrolyte: 'Electrolytes',
  renal: 'Renal',
  composite: 'Composite',
};

export function CalibrationSyncPanel() {
  const { 
    anchors, 
    isLoading, 
    isReconciling, 
    reconcile, 
    lastReconciled,
    error,
  } = useUnifiedAnchors();

  // Group anchors by category
  const anchorsByCategory = React.useMemo(() => {
    const grouped: Record<string, typeof anchors> = {};
    for (const anchor of anchors) {
      if (!grouped[anchor.metricCategory]) {
        grouped[anchor.metricCategory] = [];
      }
      grouped[anchor.metricCategory].push(anchor);
    }
    return grouped;
  }, [anchors]);

  const categoryOrder = ['vital', 'metabolic', 'electrolyte', 'renal', 'composite'];

  return (
    <div className="space-y-6">
      {/* Header with Sync Controls */}
      <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
        <div>
          <h3 className="font-semibold text-blue-800 dark:text-blue-200 flex items-center gap-2">
            <Target className="h-5 w-5" />
            Unified Calibration Anchors
          </h3>
          <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
            Consolidated calibration data from all sources
          </p>
          {lastReconciled && (
            <p className="text-xs text-blue-500 mt-1 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Last synced: {lastReconciled.toLocaleString()}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-white">
            {anchors.length} anchors
          </Badge>
          <Button 
            onClick={() => reconcile()} 
            disabled={isReconciling}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", isReconciling && "animate-spin")} />
            {isReconciling ? 'Syncing...' : 'Sync All Sources'}
          </Button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            {error}
          </p>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Loading calibration anchors...</p>
        </div>
      ) : anchors.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Database className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="font-medium">No Calibration Anchors Found</p>
          <p className="text-sm mt-2">
            Complete health prescreening, enter lab results, or add manual calibrations to populate anchors.
          </p>
          <Button onClick={() => reconcile()} className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Scan All Sources
          </Button>
        </div>
      ) : (
        /* Anchor Categories */
        <div className="space-y-6">
          {categoryOrder.map(category => {
            const categoryAnchors = anchorsByCategory[category];
            if (!categoryAnchors || categoryAnchors.length === 0) return null;
            
            const CategoryIcon = CATEGORY_ICONS[category] || Target;
            
            return (
              <div key={category} className="space-y-3">
                <h4 className="font-semibold text-united-navy flex items-center gap-2">
                  <CategoryIcon className="h-4 w-4 text-united-gold" />
                  {CATEGORY_LABELS[category] || category}
                  <Badge variant="outline" className="text-xs">
                    {categoryAnchors.length}
                  </Badge>
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryAnchors.map(anchor => {
                    const colors = RISK_BAND_COLORS[anchor.riskBand];
                    
                    return (
                      <div 
                        key={anchor.id || anchor.metricType}
                        className={cn(
                          "p-3 rounded-lg border",
                          colors.border,
                          colors.bg
                        )}
                      >
                        {/* Metric Name & Risk Band */}
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm capitalize">
                            {anchor.metricType.replace(/_/g, ' ')}
                          </span>
                          <Badge 
                            variant="outline"
                            className={cn("text-xs", colors.text, colors.border)}
                          >
                            {anchor.riskBand}
                          </Badge>
                        </div>
                        
                        {/* Anchor Value */}
                        <div className="text-lg font-bold text-united-navy dark:text-united-gold">
                          {anchor.anchorValue} {anchor.anchorUnit}
                        </div>
                        
                        {/* Value Range */}
                        <div className="text-sm text-muted-foreground">
                          Range: {anchor.valueRange}
                        </div>
                        
                        {/* Source Info */}
                        <div className="mt-2 pt-2 border-t border-current/10">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <FileText className="h-3 w-3" />
                            <span>{formatSourceType(anchor.sourceType)}</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                            <Clock className="h-3 w-3" />
                            <span>{formatSourceDate(anchor.sourceDate)}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground/70 mt-0.5">
                            <Database className="h-2.5 w-2.5" />
                            <span>{anchor.sourceTable}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Source Legend */}
      <div className="mt-6 p-3 bg-muted/30 rounded-lg">
        <h4 className="text-xs font-semibold text-muted-foreground mb-2">Data Source Priority (Highest to Lowest)</h4>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Clinical Lab', type: 'clinical' },
            { label: 'User Calibration', type: 'user_calibration' },
            { label: 'Lab Test', type: 'diagnostic' },
            { label: 'Health Screening', type: 'prescreening' },
            { label: 'AcuVital Scan', type: 'scan' },
          ].map(source => (
            <Badge key={source.type} variant="outline" className="text-[10px]">
              {source.label}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CalibrationSyncPanel;
