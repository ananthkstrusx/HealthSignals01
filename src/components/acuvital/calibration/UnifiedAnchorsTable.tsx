/**
 * Unified Anchors Table Component
 * 
 * Displays all calibration anchors from acuvital_unified_anchors table.
 * Shows metric type, value, source, date, and risk band.
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Database, 
  RefreshCw, 
  Target, 
  Activity,
  Droplets,
  Zap,
  Heart,
  Thermometer,
  Wind,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { RISK_BAND_COLORS, type RiskBandLevel } from '@/config/acuvitalRiskBands.config';
import type { UnifiedAnchor } from '@/services/acuvital/unifiedAnchorReconciler';

// Metric display configuration
const METRIC_DISPLAY: Record<string, { label: string; icon: React.ElementType }> = {
  heart_rate: { label: 'Heart Rate', icon: Heart },
  blood_pressure_systolic: { label: 'Systolic BP', icon: Activity },
  blood_pressure_diastolic: { label: 'Diastolic BP', icon: Activity },
  spo2: { label: 'SpO₂', icon: Wind },
  respiratory_rate: { label: 'Respiratory Rate', icon: Wind },
  temperature: { label: 'Temperature', icon: Thermometer },
  hemoglobin: { label: 'Hemoglobin', icon: Droplets },
  hba1c: { label: 'HbA1c', icon: Droplets },
  glucose: { label: 'Glucose', icon: Zap },
  cholesterol_total: { label: 'Total Cholesterol', icon: Droplets },
  ldl: { label: 'LDL', icon: Droplets },
  hdl: { label: 'HDL', icon: Droplets },
  triglycerides: { label: 'Triglycerides', icon: Droplets },
  sodium: { label: 'Sodium', icon: Zap },
  potassium: { label: 'Potassium', icon: Zap },
  chloride: { label: 'Chloride', icon: Zap },
  calcium: { label: 'Calcium', icon: Zap },
  magnesium: { label: 'Magnesium', icon: Zap },
  creatinine: { label: 'Creatinine', icon: Droplets },
  bun: { label: 'BUN', icon: Droplets },
  egfr: { label: 'eGFR', icon: Droplets },
};

// Category grouping
const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  vital: { label: 'Vital', color: 'bg-united-gold/20 text-united-navy border-united-gold' },
  metabolic: { label: 'Metabolic', color: 'bg-united-blue/20 text-united-navy border-united-blue' },
  electrolyte: { label: 'Electrolyte', color: 'bg-purple-100 text-purple-800 border-purple-300' },
  renal: { label: 'Renal', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  composite: { label: 'Composite', color: 'bg-gray-100 text-gray-800 border-gray-300' },
};

// Source type display
const SOURCE_LABELS: Record<string, string> = {
  clinical: 'Clinical Lab',
  diagnostic: 'Diagnostic',
  prescreening: 'Health Prescreening',
  user_calibration: 'Manual Entry',
  scan: 'AcuVital Scan',
};

interface UnifiedAnchorsTableProps {
  onAddCalibration?: () => void;
}

export function UnifiedAnchorsTable({ onAddCalibration }: UnifiedAnchorsTableProps) {
  const { 
    anchors, 
    isLoading, 
    isReconciling, 
    reconcile, 
    lastReconciled,
    error,
    formatSource,
    formatDate,
  } = useUnifiedAnchors();

  // Group anchors by category
  const groupedAnchors = React.useMemo(() => {
    const groups: Record<string, UnifiedAnchor[]> = {
      vital: [],
      metabolic: [],
      electrolyte: [],
      renal: [],
      composite: [],
    };
    
    anchors.forEach(anchor => {
      const category = anchor.metricCategory || 'composite';
      if (groups[category]) {
        groups[category].push(anchor);
      } else {
        groups.composite.push(anchor);
      }
    });
    
    return groups;
  }, [anchors]);

  if (isLoading) {
    return (
      <Card className="border-united-gold/30">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-1" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/50 bg-destructive/5">
        <CardContent className="py-6">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" className="mt-2" onClick={() => reconcile()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-lg text-united-navy">
                Unified Calibration Anchors
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {anchors.length} active calibration points forming your ML baseline
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {lastReconciled && (
              <span className="text-[10px] text-muted-foreground">
                Updated: {lastReconciled.toLocaleDateString()}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => reconcile()}
              disabled={isReconciling}
              className="gap-1 border-united-gold text-united-navy hover:bg-united-gold/10"
            >
              <RefreshCw className={cn("h-3 w-3", isReconciling && "animate-spin")} />
              Sync
            </Button>
            {onAddCalibration && (
              <Button
                size="sm"
                onClick={onAddCalibration}
                className="gap-1 bg-united-gold text-united-navy hover:bg-united-gold/90"
              >
                <Target className="h-3 w-3" />
                Add
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        {anchors.length === 0 ? (
          <div className="py-8 text-center">
            <Database className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              No calibration anchors found.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Add clinical reference values or complete health prescreening to calibrate.
            </p>
            {onAddCalibration && (
              <Button
                variant="outline"
                size="sm"
                onClick={onAddCalibration}
                className="mt-4 gap-1 border-united-gold text-united-navy"
              >
                <Target className="h-3 w-3" />
                Add First Calibration
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedAnchors).map(([category, categoryAnchors]) => {
              if (categoryAnchors.length === 0) return null;
              
              const categoryConfig = CATEGORY_LABELS[category] || CATEGORY_LABELS.composite;
              
              return (
                <div key={category} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className={cn("text-[10px] font-medium", categoryConfig.color)}
                    >
                      {categoryConfig.label}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      {categoryAnchors.length} metric{categoryAnchors.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  
                  <div className="rounded-md border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="w-[180px] text-xs">Metric</TableHead>
                          <TableHead className="text-xs">Anchor Value</TableHead>
                          <TableHead className="text-xs">Risk Band</TableHead>
                          <TableHead className="text-xs hidden sm:table-cell">Source</TableHead>
                          <TableHead className="text-xs hidden md:table-cell">Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {categoryAnchors.map((anchor) => {
                          const display = METRIC_DISPLAY[anchor.metricType] || {
                            label: anchor.metricType.replace(/_/g, ' '),
                            icon: Target,
                          };
                          const Icon = display.icon;
                          const riskColors = RISK_BAND_COLORS[anchor.riskBand as RiskBandLevel] || RISK_BAND_COLORS.Low;
                          
                          return (
                            <TableRow key={anchor.metricType}>
                              <TableCell className="py-2">
                                <div className="flex items-center gap-2">
                                  <Icon className="h-4 w-4 text-united-gold" />
                                  <span className="text-sm font-medium text-united-navy">
                                    {display.label}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="py-2">
                                <span className="text-sm font-semibold text-united-navy">
                                  {anchor.anchorValue} {anchor.anchorUnit}
                                </span>
                              </TableCell>
                              <TableCell className="py-2">
                                <Badge 
                                  variant="outline" 
                                  className={cn(
                                    "text-[10px]",
                                    riskColors.bg,
                                    riskColors.text,
                                    riskColors.border
                                  )}
                                >
                                  {anchor.riskBand}
                                </Badge>
                              </TableCell>
                              <TableCell className="py-2 hidden sm:table-cell">
                                <span className="text-xs text-muted-foreground">
                                  {SOURCE_LABELS[anchor.sourceType] || anchor.sourceType}
                                </span>
                              </TableCell>
                              <TableCell className="py-2 hidden md:table-cell">
                                <span className="text-xs text-muted-foreground">
                                  {anchor.sourceDate.toLocaleDateString()}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default UnifiedAnchorsTable;
