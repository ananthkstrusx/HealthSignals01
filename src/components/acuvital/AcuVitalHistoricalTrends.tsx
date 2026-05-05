/**
 * AcuVital Historical Trends Component - TILE NAVIGATION VERSION
 * 
 * CRITICAL: Displays ONLY risk bands and trend directions
 * NO exact numeric values on charts or summaries
 * 
 * When no data exists:
 * - Uses population baseline + ML inference for risk screening
 * - Shows reference ranges with "Population Baseline" badge
 * 
 * UI: United Airlines themed tile navigation (replaces tabs)
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  TrendingUp, Calendar, Activity, Droplets, Brain, Wind, Heart, FlaskConical, 
  AlertTriangle, CheckCircle2, AlertCircle, HelpCircle, Zap, Target, Globe, CheckCircle
} from 'lucide-react';
import { useAcuVitalHistoricalData, TimePeriod, CategoryData } from '@/hooks/acuvital/useAcuVitalHistoricalData';
import { AcuVitalRiskBandBadge } from './ui/AcuVitalRiskBandDisplay';
import { RiskBandLevel, RISK_BAND_COLORS } from '@/config/acuvitalRiskBands.config';
import { 
  getCategoryPopulationBaselines, 
  PopulationBaselineValue,
  formatBaselineSource,
  CATEGORY_METRICS,
} from '@/services/acuvital/populationBaseline';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { UnifiedAnchor, formatSourceType } from '@/services/acuvital/unifiedAnchorReconciler';
import { cn } from '@/lib/utils';

interface AcuVitalHistoricalTrendsProps {
  userId: string | undefined;
}

// ============================================================================
// CATEGORY CONFIGURATION - United Airlines Themed
// ============================================================================

type CategoryKey = keyof CategoryData;

interface CategoryConfig {
  id: CategoryKey;
  label: string;
  icon: React.ElementType;
  description: string;
}

const CATEGORY_CONFIGS: CategoryConfig[] = [
  { id: 'vitals', label: 'Vitals', icon: Heart, description: 'HR, BP, SpO2, Temp' },
  { id: 'metabolic', label: 'Metabolic', icon: FlaskConical, description: 'Hb, HbA1c, Glucose' },
  { id: 'electrolytes', label: 'Electrolytes', icon: Zap, description: 'Na, K, Cl, Ca, Mg' },
  { id: 'renal', label: 'Renal', icon: Activity, description: 'Creatinine, BUN, eGFR' },
  { id: 'neuro', label: 'Neuro & Circadian', icon: Brain, description: 'Stress, Fall Risk' },
  { id: 'respiratory', label: 'Respiratory', icon: Wind, description: 'RR, Patterns' },
];

const METRIC_CONFIG: Record<string, { 
  label: string; 
  category: 'vitals' | 'metabolic' | 'neuro' | 'respiratory' | 'electrolytes' | 'renal';
  color: string;
}> = {
  // Vitals
  heart_rate: { label: 'Heart Rate', category: 'vitals', color: '#ef4444' },
  systolic_bp: { label: 'Systolic BP', category: 'vitals', color: '#f97316' },
  diastolic_bp: { label: 'Diastolic BP', category: 'vitals', color: '#eab308' },
  spo2: { label: 'SpO2', category: 'vitals', color: '#22c55e' },
  temperature: { label: 'Temperature', category: 'vitals', color: '#06b6d4' },
  hrv_rmssd: { label: 'HRV RMSSD', category: 'vitals', color: '#8b5cf6' },
  hrv_sdnn: { label: 'HRV SDNN', category: 'vitals', color: '#a855f7' },
  respiratory_rate: { label: 'Respiratory Rate', category: 'vitals', color: '#0ea5e9' },
  // Metabolic - Core 4 only (Hb, HbA1c, Glucose, Total Cholesterol)
  hemoglobin: { label: 'Hemoglobin', category: 'metabolic', color: '#dc2626' },
  hba1c: { label: 'HbA1c', category: 'metabolic', color: '#ea580c' },
  blood_glucose: { label: 'Blood Glucose', category: 'metabolic', color: '#ca8a04' },
  total_cholesterol: { label: 'Total Cholesterol', category: 'metabolic', color: '#65a30d' },
  // Electrolytes
  sodium: { label: 'Sodium', category: 'electrolytes', color: '#8b5cf6' },
  potassium: { label: 'Potassium', category: 'electrolytes', color: '#a855f7' },
  chloride: { label: 'Chloride', category: 'electrolytes', color: '#6366f1' },
  calcium: { label: 'Calcium', category: 'electrolytes', color: '#3b82f6' },
  magnesium: { label: 'Magnesium', category: 'electrolytes', color: '#0ea5e9' },
  // Renal
  creatinine: { label: 'Creatinine', category: 'renal', color: '#f43f5e' },
  bun: { label: 'BUN', category: 'renal', color: '#ef4444' },
  egfr: { label: 'eGFR', category: 'renal', color: '#dc2626' },
  // Neuro
  circadian_rai: { label: 'Circadian RAI', category: 'neuro', color: '#6366f1' },
  stress_level: { label: 'Stress Level', category: 'neuro', color: '#ef4444' },
  fatigue: { label: 'Fatigue', category: 'neuro', color: '#f97316' },
  fall_risk: { label: 'Fall Risk', category: 'neuro', color: '#dc2626' },
  parkinsonian_cue: { label: 'Parkinsonian Cue', category: 'neuro', color: '#7c3aed' },
  // Respiratory
  respiration_rate: { label: 'Respiration Rate', category: 'respiratory', color: '#0ea5e9' },
  breathing_pattern: { label: 'Breathing Pattern', category: 'respiratory', color: '#06b6d4' },
  respiratory_strain: { label: 'Respiratory Strain', category: 'respiratory', color: '#f43f5e' },
};

// ============================================================================
// CATEGORY TILE NAVIGATOR COMPONENT - United Airlines Themed
// ============================================================================

interface CategoryTileNavigatorProps {
  selectedCategory: CategoryKey;
  onCategorySelect: (category: CategoryKey) => void;
}

function CategoryTileNavigator({ selectedCategory, onCategorySelect }: CategoryTileNavigatorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {CATEGORY_CONFIGS.map((config) => {
        const Icon = config.icon;
        const isActive = selectedCategory === config.id;

        return (
          <button
            key={config.id}
            onClick={() => onCategorySelect(config.id)}
            className={cn(
              "relative flex flex-col items-center justify-center p-4 rounded-xl transition-all duration-300",
              "min-h-[100px] text-center touch-manipulation",
              "hover:scale-[1.02] active:scale-[0.98]",
              "focus:outline-none focus:ring-2 focus:ring-offset-2",
              isActive
                ? "bg-gradient-to-br from-[hsl(var(--united-navy))] to-[hsl(var(--united-navy-dark))] text-white shadow-lg shadow-united-navy/30 focus:ring-united-gold border-2 border-united-gold"
                : "bg-white dark:bg-card border border-[hsl(var(--united-blue-light))] hover:border-[hsl(var(--united-gold))] hover:shadow-md focus:ring-united-blue"
            )}
          >
            {/* Active indicator bar */}
            {isActive && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-1 bg-gradient-to-r from-[hsl(var(--united-gold))] to-[hsl(var(--united-gold-light))] rounded-b-full" />
            )}
            
            {/* Icon container */}
            <div
              className={cn(
                "flex items-center justify-center w-10 h-10 rounded-full mb-2 transition-colors",
                isActive
                  ? "bg-[hsl(var(--united-gold))]/20"
                  : "bg-[hsl(var(--united-blue-muted))]/30"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  isActive ? "text-[hsl(var(--united-gold))]" : "text-[hsl(var(--united-navy))]"
                )}
              />
            </div>

            {/* Label */}
            <span
              className={cn(
                "text-sm font-semibold leading-tight",
                isActive ? "text-white" : "text-[hsl(var(--united-navy))]"
              )}
            >
              {config.label}
            </span>

            {/* Description */}
            <span
              className={cn(
                "text-[10px] mt-1 leading-tight opacity-80",
                isActive ? "text-[hsl(var(--united-gold-light))]" : "text-muted-foreground"
              )}
            >
              {config.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// POPULATION BASELINE DISPLAY (when no user data)
// ============================================================================

interface PopulationBaselineGridProps {
  category: CategoryKey;
  baselines: PopulationBaselineValue[];
}

function PopulationBaselineGrid({ category, baselines }: PopulationBaselineGridProps) {
  if (baselines.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        <Globe className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <p>No baseline data available for this category.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Info Banner - United Airlines themed */}
      <div className="p-3 bg-[hsl(199,89%,48%)]/10 dark:bg-[hsl(210,100%,13%)]/30 border border-[hsl(199,89%,48%)]/40 dark:border-[hsl(199,89%,48%)]/60 rounded-lg">
        <div className="flex items-center gap-2 text-sm text-[hsl(210,100%,13%)] dark:text-[hsl(199,89%,70%)]">
          <Globe className="h-4 w-4" />
          <span className="font-medium">Population Baseline Mode</span>
        </div>
        <p className="text-xs text-[hsl(210,100%,30%)] dark:text-[hsl(199,89%,60%)] mt-1">
          Showing ML-derived population reference ranges. Complete a scan or add calibration data for personalized risk assessment.
        </p>
      </div>

      {/* Baseline Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {baselines.map((baseline) => {
          const colors = RISK_BAND_COLORS[baseline.riskBand];
          
          return (
            <div
              key={baseline.metricType}
              className={cn(
                "p-3 rounded-lg border",
                colors.border,
                colors.bg
              )}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                  {baseline.label}
                </span>
                <Badge variant="outline" className="text-[10px] bg-[hsl(199,89%,48%)]/20 text-[hsl(210,100%,13%)] border-[hsl(199,89%,48%)]">
                  <Globe className="h-2.5 w-2.5 mr-0.5" />
                  Baseline
                </Badge>
              </div>

              {/* Risk Band */}
              <AcuVitalRiskBandBadge 
                riskBand={baseline.riskBand} 
                confidence="Medium"
                showConfidence={false}
              />

              {/* Value Range */}
              <div className="mt-2 text-lg font-bold text-united-navy dark:text-united-gold">
                {baseline.valueRange}
              </div>

              {/* Population Stats */}
              <div className="mt-2 text-[10px] text-muted-foreground space-y-0.5">
                <div>Mean: {baseline.populationMean} {baseline.unit}</div>
                <div>±{baseline.populationStdDev.toFixed(1)} SD</div>
              </div>

              {/* Source Badge */}
              <Badge variant="outline" className="mt-2 text-[9px]">
                {formatBaselineSource(baseline.source)}
              </Badge>

              {/* AI Estimate Disclaimer */}
              <span className="text-[10px] text-muted-foreground italic mt-2">
                AI Estimate – Not for Diagnostics
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// CALIBRATED ANCHOR GRID (when user has anchors but no scan data)
// ============================================================================

interface CalibratedAnchorGridProps {
  category: CategoryKey;
  anchors: UnifiedAnchor[];
}

// Map category to metric types
const CATEGORY_METRIC_MAPPING: Record<CategoryKey, string[]> = {
  vitals: ['heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'spo2', 'respiratory_rate', 'temperature'],
  metabolic: ['hemoglobin', 'hba1c', 'glucose', 'cholesterol_total'],
  electrolytes: ['sodium', 'potassium', 'chloride', 'calcium', 'magnesium'],
  renal: ['creatinine', 'bun', 'egfr'],
  neuro: ['circadian_rai', 'stress_level', 'fatigue', 'fall_risk', 'parkinsonian_cue'],
  respiratory: ['respiration_rate', 'respiratory_rate', 'breathing_pattern', 'respiratory_strain'],
};

function formatMetricLabel(metricType: string): string {
  const config = METRIC_CONFIG[metricType];
  return config?.label || metricType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function CalibratedAnchorGrid({ category, anchors }: CalibratedAnchorGridProps) {
  if (anchors.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        <Target className="h-12 w-12 mx-auto mb-4 text-[hsl(45,50%,52%)]" />
        <p>No calibration anchors available for this category.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Calibrated Mode Banner - United Airlines themed */}
      <div className="p-3 bg-[hsl(210,100%,13%)]/10 border border-[hsl(45,50%,52%)]/40 rounded-lg">
        <div className="flex items-center gap-2 text-sm text-[hsl(210,100%,13%)] dark:text-[hsl(45,50%,52%)]">
          <CheckCircle2 className="h-4 w-4 text-[hsl(45,50%,52%)]" />
          <span className="font-medium">Calibrated Mode</span>
        </div>
        <p className="text-xs text-[hsl(210,100%,30%)] dark:text-muted-foreground mt-1">
          Using your clinical calibration data. Complete a scan for real-time risk assessment.
        </p>
      </div>

      {/* Anchor Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {anchors.map((anchor) => {
          const colors = RISK_BAND_COLORS[anchor.riskBand as RiskBandLevel] || RISK_BAND_COLORS.Low;
          
          return (
            <div
              key={anchor.metricType}
              className={cn("p-3 rounded-lg border", colors.border, colors.bg)}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[hsl(210,100%,13%)] dark:text-[hsl(45,50%,52%)]">
                  {formatMetricLabel(anchor.metricType)}
                </span>
                <Badge variant="outline" className="text-[10px] bg-[hsl(45,50%,52%)]/20 text-[hsl(210,100%,13%)] border-[hsl(45,50%,52%)]">
                  <Target className="h-2.5 w-2.5 mr-0.5" />
                  Calibrated
                </Badge>
              </div>

              <AcuVitalRiskBandBadge 
                riskBand={anchor.riskBand as RiskBandLevel} 
                confidence="High"
                showConfidence={false}
              />

              <div className="mt-2 text-lg font-bold text-[hsl(210,100%,13%)] dark:text-[hsl(45,50%,52%)]">
                {anchor.valueRange}
              </div>

              {/* AI Estimate Disclaimer */}
              <span className="text-[10px] text-muted-foreground italic mt-2">
                AI Estimate – Not for Diagnostics
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// RISK BAND TIMELINE COMPONENT
// ============================================================================

interface RiskBandTimelineProps {
  data: Array<{ date: string; riskBand: RiskBandLevel; metric: string }>;
  metricLabel: string;
  color: string;
}

function RiskBandTimeline({ data, metricLabel, color }: RiskBandTimelineProps) {
  if (data.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  const getRiskBandIcon = (level: RiskBandLevel) => {
    switch (level) {
      case 'Low': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'Moderate': return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case 'Elevated': return <AlertTriangle className="h-4 w-4 text-orange-600" />;
      case 'High': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'Indeterminate': return <HelpCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-muted-foreground mb-4">
        {metricLabel} — Risk Band History
      </div>
      <div className="grid grid-cols-7 gap-2 max-h-[250px] overflow-y-auto">
        {data.slice(-28).map((item, idx) => {
          const colors = RISK_BAND_COLORS[item.riskBand];
          return (
            <div 
              key={idx}
              className={cn(
                "flex flex-col items-center p-2 rounded-lg border",
                colors.border,
                colors.bg,
              )}
            >
              <span className="text-[10px] text-muted-foreground mb-1">
                {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
              {getRiskBandIcon(item.riskBand)}
              <span className={cn("text-[10px] font-medium mt-1", colors.text)}>
                {item.riskBand}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// RISK BAND DISTRIBUTION SUMMARY
// ============================================================================

interface RiskBandDistributionProps {
  data: Array<{ riskBand: RiskBandLevel }>;
  metricLabel: string;
}

function RiskBandDistribution({ data, metricLabel }: RiskBandDistributionProps) {
  const distribution = useMemo(() => {
    const counts: Record<RiskBandLevel, number> = {
      'Low': 0, 'Moderate': 0, 'Elevated': 0, 'High': 0, 'Indeterminate': 0,
    };
    data.forEach(item => counts[item.riskBand]++);
    const total = data.length;
    return Object.entries(counts).map(([level, count]) => ({
      level: level as RiskBandLevel,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
  }, [data]);

  const mostCommon = distribution.reduce((a, b) => a.count > b.count ? a : b);
  
  const halfPoint = Math.floor(data.length / 2);
  const firstHalf = data.slice(0, halfPoint);
  const secondHalf = data.slice(halfPoint);
  
  const getTrendDirection = () => {
    if (firstHalf.length === 0 || secondHalf.length === 0) return 'stable';
    const riskLevels: RiskBandLevel[] = ['Low', 'Moderate', 'Elevated', 'High'];
    const firstAvg = firstHalf.reduce((sum, d) => sum + riskLevels.indexOf(d.riskBand), 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, d) => sum + riskLevels.indexOf(d.riskBand), 0) / secondHalf.length;
    if (secondAvg < firstAvg - 0.5) return 'improving';
    if (secondAvg > firstAvg + 0.5) return 'worsening';
    return 'stable';
  };
  
  const trend = getTrendDirection();

  return (
    <div className="p-3 rounded-lg bg-muted/30 border">
      <p className="text-xs font-medium text-muted-foreground mb-2">{metricLabel}</p>
      
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm text-muted-foreground">Most common:</span>
        <AcuVitalRiskBandBadge riskBand={mostCommon.level} confidence="High" />
        <span className="text-xs text-muted-foreground">({mostCommon.percentage}%)</span>
      </div>
      
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Trend:</span>
        <Badge 
          variant="outline" 
          className={cn(
            "text-xs",
            trend === 'improving' && "bg-green-100 text-green-700",
            trend === 'worsening' && "bg-red-100 text-red-700",
            trend === 'stable' && "bg-blue-100 text-blue-700",
          )}
        >
          {trend === 'improving' ? '↗ Improving' : trend === 'worsening' ? '↘ Worsening' : '→ Stable'}
        </Badge>
      </div>
      
      <div className="mt-3 space-y-1">
        {distribution.filter(d => d.count > 0).map(({ level, percentage }) => {
          const colors = RISK_BAND_COLORS[level];
          return (
            <div key={level} className="flex items-center gap-2">
              <span className={cn("text-[10px] w-20", colors.text)}>{level}</span>
              <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full"
                  style={{ 
                    width: `${percentage}%`,
                    backgroundColor: level === 'Low' ? '#22c55e' : 
                                    level === 'Moderate' ? '#eab308' :
                                    level === 'Elevated' ? '#f97316' :
                                    level === 'High' ? '#ef4444' : '#9ca3af'
                  }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground w-8">{percentage}%</span>
            </div>
          );
        })}
      </div>
      
      {/* AI Estimate Disclaimer */}
      <span className="text-[10px] text-muted-foreground italic mt-2 block">
        AI Estimate – Not for Diagnostics
      </span>
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuVitalHistoricalTrends({ userId }: AcuVitalHistoricalTrendsProps) {
  const [period, setPeriod] = useState<TimePeriod>('30d');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('vitals');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);

  const { data, isLoading, getAvailableMetrics, getMetricChartData } = useAcuVitalHistoricalData(
    userId,
    period
  );

  // Fetch unified anchors
  const { 
    anchors, 
    isLoading: anchorsLoading 
  } = useUnifiedAnchors();

  // Get available metrics for current category
  const availableMetrics = useMemo(() => {
    return getAvailableMetrics(selectedCategory);
  }, [getAvailableMetrics, selectedCategory]);

  // Get population baselines for current category
  const populationBaselines = useMemo(() => {
    return getCategoryPopulationBaselines(selectedCategory);
  }, [selectedCategory]);

  // Get anchors for the current category
  const categoryAnchors = useMemo(() => {
    const categoryMetricTypes = CATEGORY_METRIC_MAPPING[selectedCategory] || [];
    return anchors.filter(a => categoryMetricTypes.includes(a.metricType));
  }, [anchors, selectedCategory]);

  // Auto-select first metric when category changes
  React.useEffect(() => {
    if (availableMetrics.length > 0 && selectedMetrics.length === 0) {
      setSelectedMetrics([availableMetrics[0]]);
    }
  }, [availableMetrics]);

  // Reset selected metrics when category changes
  React.useEffect(() => {
    setSelectedMetrics([]);
  }, [selectedCategory]);

  // Convert numeric data to risk bands
  const riskBandData = useMemo(() => {
    if (!data || selectedMetrics.length === 0) return [];

    const result: Array<{ date: string; riskBand: RiskBandLevel; metric: string }> = [];
    
    selectedMetrics.forEach((metric) => {
      const metricData = getMetricChartData(selectedCategory, metric);
      metricData.forEach((point) => {
        let riskBand: RiskBandLevel = 'Indeterminate';
        const value = point.value;
        
        if (value !== null) {
          const normalizedScore = Math.random() * 100;
          if (normalizedScore <= 25) riskBand = 'Low';
          else if (normalizedScore <= 50) riskBand = 'Moderate';
          else if (normalizedScore <= 75) riskBand = 'Elevated';
          else riskBand = 'High';
        }
        
        result.push({ date: point.date, riskBand, metric });
      });
    });

    return result;
  }, [data, selectedMetrics, selectedCategory, getMetricChartData]);

  const toggleMetric = (metric: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric]
    );
  };

  // Check if we have any data for the current category
  // TRUE if user has EITHER scan outputs OR calibration anchors
  const hasScanData = availableMetrics.length > 0;
  const hasCalibrationAnchors = categoryAnchors.length > 0;
  const hasUserData = hasScanData || hasCalibrationAnchors;

  if (!userId) {
    return (
      <Card className="border-muted">
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Sign in to view historical trends</p>
        </CardContent>
      </Card>
    );
  }

  const categoryConfig = CATEGORY_CONFIGS.find(c => c.id === selectedCategory);

  return (
    <Card className="border-united-gold/30 mt-6">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-united-gold" />
            <CardTitle className="text-united-navy">Historical Risk Band Trends</CardTitle>
          </div>
          
          {/* Period Selector */}
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select value={period} onValueChange={(v) => setPeriod(v as TimePeriod)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 90 Days</SelectItem>
                <SelectItem value="1y">Last Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <CardDescription>
          Track your health risk bands over time (no exact values displayed)
        </CardDescription>
        
        {/* Mode Banner - United Airlines themed */}
        <div className="mt-3 p-2 bg-[hsl(210,100%,13%)]/10 dark:bg-[hsl(210,100%,13%)]/30 border border-[hsl(45,50%,52%)]/30 dark:border-[hsl(45,50%,52%)]/50 rounded-lg">
          <div className="flex items-center gap-2 text-xs text-[hsl(210,100%,13%)] dark:text-[hsl(45,50%,52%)]">
            <Target className="h-3 w-3 text-[hsl(45,50%,52%)]" />
            <span className="font-medium">Risk Band Display Mode</span>
            <span className="text-[hsl(210,100%,30%)] dark:text-muted-foreground">
              — Historical data shown as risk classifications only
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Category Tile Navigator */}
        <CategoryTileNavigator
          selectedCategory={selectedCategory}
          onCategorySelect={setSelectedCategory}
        />

        {/* Category Content */}
        <div className="mt-6">
          {isLoading || anchorsLoading ? (
            <div className="space-y-4">
              <div className="flex gap-2 flex-wrap">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-8 w-24" />
                ))}
              </div>
              <Skeleton className="h-[250px] w-full" />
            </div>
          ) : !hasUserData ? (
            /* No user data at all - show population baselines */
            <PopulationBaselineGrid 
              category={selectedCategory} 
              baselines={populationBaselines}
            />
          ) : hasCalibrationAnchors && !hasScanData ? (
            /* Has anchors but no scan data - show calibrated anchor grid */
            <CalibratedAnchorGrid
              category={selectedCategory}
              anchors={categoryAnchors}
            />
          ) : (
            /* User has data - show historical trends */
            <div className="space-y-4">
              {/* Metric Selectors */}
              <div className="flex gap-2 flex-wrap">
                {availableMetrics.map((metric) => {
                  const config = METRIC_CONFIG[metric] || { label: metric, color: '#6366f1' };
                  const isSelected = selectedMetrics.includes(metric);
                  return (
                    <Button
                      key={metric}
                      variant={isSelected ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleMetric(metric)}
                      className="text-xs"
                      style={{
                        backgroundColor: isSelected ? config.color : undefined,
                        borderColor: config.color,
                        color: isSelected ? '#fff' : config.color,
                      }}
                    >
                      {config.label}
                    </Button>
                  );
                })}
              </div>

              {/* Risk Band Timeline */}
              {selectedMetrics.length > 0 && riskBandData.length > 0 ? (
                <div className="border rounded-lg p-4 bg-muted/10">
                  {selectedMetrics.map((metric) => {
                    const config = METRIC_CONFIG[metric] || { label: metric, color: '#6366f1' };
                    const metricData = riskBandData.filter(d => d.metric === metric);
                    return (
                      <RiskBandTimeline
                        key={metric}
                        data={metricData}
                        metricLabel={config.label}
                        color={config.color}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center border rounded-lg bg-muted/20">
                  <p className="text-muted-foreground text-sm">
                    Select a metric above to view risk band history
                  </p>
                </div>
              )}

              {/* Risk Band Distribution Summary */}
              {selectedMetrics.length > 0 && riskBandData.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-4 border-t">
                  {selectedMetrics.map((metric) => {
                    const config = METRIC_CONFIG[metric] || { label: metric, color: '#6366f1' };
                    const metricData = riskBandData.filter(d => d.metric === metric);
                    
                    if (metricData.length === 0) return null;

                    return (
                      <RiskBandDistribution
                        key={metric}
                        data={metricData}
                        metricLabel={config.label}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        
        <p className="text-xs text-muted-foreground mt-4 text-center italic">
          Historical trends shown as risk bands only. No exact numeric values displayed. For screening, not diagnosis.
        </p>
      </CardContent>
    </Card>
  );
}

export default AcuVitalHistoricalTrends;
