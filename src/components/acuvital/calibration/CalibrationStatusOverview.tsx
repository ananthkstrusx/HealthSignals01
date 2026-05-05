/**
 * Calibration Status Overview Component
 * 
 * Shows a summary of calibration status across all categories.
 * Displays progress indicators and calibration depth.
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle2, 
  Circle, 
  AlertCircle,
  TrendingUp,
  Target,
  Activity,
  Droplets,
  Zap,
  Brain,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';

// Expected metrics per category
const EXPECTED_METRICS = {
  vital: ['heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'spo2', 'respiratory_rate', 'temperature'],
  metabolic: ['hemoglobin', 'hba1c', 'glucose', 'cholesterol_total'],
  electrolyte: ['sodium', 'potassium', 'chloride', 'calcium', 'magnesium'],
  renal: ['creatinine', 'bun', 'egfr'],
};

const CATEGORY_CONFIG = {
  vital: { label: 'Core Vitals', icon: Activity, color: 'text-united-gold' },
  metabolic: { label: 'Metabolic Panel', icon: Droplets, color: 'text-united-blue' },
  electrolyte: { label: 'Electrolytes', icon: Zap, color: 'text-purple-500' },
  renal: { label: 'Renal Function', icon: Brain, color: 'text-orange-500' },
};

interface CategoryStatusProps {
  category: keyof typeof EXPECTED_METRICS;
  calibratedMetrics: string[];
}

function CategoryStatus({ category, calibratedMetrics }: CategoryStatusProps) {
  const config = CATEGORY_CONFIG[category];
  const expected = EXPECTED_METRICS[category];
  const calibrated = expected.filter(m => calibratedMetrics.includes(m));
  const percentage = Math.round((calibrated.length / expected.length) * 100);
  const Icon = config.icon;

  return (
    <div className="p-3 rounded-lg border bg-card hover:border-united-gold/40 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className={cn("h-4 w-4", config.color)} />
          <span className="text-sm font-medium text-united-navy">
            {config.label}
          </span>
        </div>
        <Badge 
          variant="outline" 
          className={cn(
            "text-[10px]",
            percentage === 100 
              ? "bg-green-100 text-green-800 border-green-300" 
              : percentage > 0 
                ? "bg-united-gold/20 text-united-navy border-united-gold"
                : "bg-muted text-muted-foreground"
          )}
        >
          {calibrated.length}/{expected.length}
        </Badge>
      </div>
      
      <Progress value={percentage} className="h-1.5 mb-2" />
      
      <div className="flex flex-wrap gap-1">
        {expected.map(metric => {
          const isCalibrated = calibratedMetrics.includes(metric);
          return (
            <div
              key={metric}
              className={cn(
                "flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded-full",
                isCalibrated 
                  ? "bg-green-100 text-green-800" 
                  : "bg-muted text-muted-foreground"
              )}
            >
              {isCalibrated ? (
                <CheckCircle2 className="h-2 w-2" />
              ) : (
                <Circle className="h-2 w-2" />
              )}
              {metric.replace(/_/g, ' ').replace('blood pressure', 'BP')}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CalibrationStatusOverview() {
  const { anchors, isLoading, lastReconciled } = useUnifiedAnchors();

  // Get list of calibrated metric types
  const calibratedMetrics = React.useMemo(() => {
    return anchors.map(a => a.metricType);
  }, [anchors]);

  // Calculate overall stats
  const totalExpected = Object.values(EXPECTED_METRICS).flat().length;
  const totalCalibrated = calibratedMetrics.length;
  const overallPercentage = Math.round((totalCalibrated / totalExpected) * 100);

  // Determine calibration mode
  const calibrationMode = totalCalibrated === 0 
    ? 'Population Baseline' 
    : totalCalibrated < 5 
      ? 'Early Calibration' 
      : totalCalibrated < 15 
        ? 'Partial Calibration' 
        : 'Fully Calibrated';

  const modeColors: Record<string, string> = {
    'Population Baseline': 'bg-muted text-muted-foreground',
    'Early Calibration': 'bg-orange-100 text-orange-800 border-orange-300',
    'Partial Calibration': 'bg-united-gold/20 text-united-navy border-united-gold',
    'Fully Calibrated': 'bg-green-100 text-green-800 border-green-300',
  };

  if (isLoading) {
    return (
      <Card className="border-united-gold/30">
        <CardContent className="py-6">
          <div className="animate-pulse space-y-3">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-2 bg-muted rounded w-full" />
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-24 bg-muted rounded" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Target className="h-5 w-5 text-united-gold" />
            <CardTitle className="text-lg text-united-navy">
              Calibration Status
            </CardTitle>
          </div>
          <Badge variant="outline" className={cn("text-xs", modeColors[calibrationMode])}>
            {calibrationMode}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Overall progress */}
        <div className="p-4 bg-united-navy/5 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-united-navy">
              Overall Calibration Depth
            </span>
            <span className="text-lg font-bold text-united-gold">
              {overallPercentage}%
            </span>
          </div>
          <Progress value={overallPercentage} className="h-2" />
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>{totalCalibrated} of {totalExpected} metrics calibrated</span>
            {lastReconciled && (
              <span>Last sync: {lastReconciled.toLocaleDateString()}</span>
            )}
          </div>
        </div>

        {/* Category breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(EXPECTED_METRICS) as Array<keyof typeof EXPECTED_METRICS>).map(category => (
            <CategoryStatus
              key={category}
              category={category}
              calibratedMetrics={calibratedMetrics}
            />
          ))}
        </div>

        {/* Info message */}
        {calibrationMode === 'Population Baseline' && (
          <div className="p-3 bg-united-blue-muted/30 rounded-lg flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-united-navy mt-0.5 flex-shrink-0" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-united-navy mb-1">Population Baseline Mode Active</p>
              <p>
                ML is using demographic-adjusted reference ranges. Add clinical calibration 
                data to enable personalized risk assessment with tighter confidence bands.
              </p>
            </div>
          </div>
        )}

        {calibrationMode !== 'Population Baseline' && calibrationMode !== 'Fully Calibrated' && (
          <div className="p-3 bg-united-gold/10 rounded-lg flex items-start gap-2">
            <TrendingUp className="h-4 w-4 text-united-gold mt-0.5 flex-shrink-0" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-united-navy mb-1">Calibration In Progress</p>
              <p>
                Add more clinical values to improve ML accuracy. Focus on core vitals and 
                metabolic panel for the best risk assessment coverage.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CalibrationStatusOverview;
