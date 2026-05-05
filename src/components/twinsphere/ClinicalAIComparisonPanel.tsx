/**
 * ClinicalAIComparisonPanel Component
 * Compares clinical readings from Health Data Management vs AI estimates
 * Shows concordance between different data sources
 */

import { Scale, Heart, Activity, Thermometer, Wind, Droplets, AlertCircle, Check } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ClinicalVitalSigns } from '@/hooks/useTwinSphereHealthData';
import { VitalFusionData } from '@/pages/ai/twinsphere/types/TwinState';
import { format, formatDistanceToNow } from 'date-fns';

interface ClinicalAIComparisonPanelProps {
  clinicalVitals: ClinicalVitalSigns;
  aiVitals: VitalFusionData;
  className?: string;
}

interface ComparisonMetric {
  label: string;
  icon: React.ReactNode;
  clinicalValue: number | null;
  aiValue: number | null;
  unit: string;
  tolerance: number; // % difference for concordance
}

const getConcordanceStatus = (clinical: number | null, ai: number | null, tolerance: number): 'concordant' | 'discordant' | 'insufficient' => {
  if (clinical === null || ai === null) return 'insufficient';
  const diff = Math.abs(clinical - ai) / Math.max(clinical, ai) * 100;
  return diff <= tolerance ? 'concordant' : 'discordant';
};

const getConcordanceBadge = (status: 'concordant' | 'discordant' | 'insufficient') => {
  switch (status) {
    case 'concordant':
      return <Badge variant="default" className="text-xs bg-green-500/10 text-green-600 border-green-500/30"><Check className="h-3 w-3 mr-1" />Aligned</Badge>;
    case 'discordant':
      return <Badge variant="destructive" className="text-xs"><AlertCircle className="h-3 w-3 mr-1" />Divergent</Badge>;
    case 'insufficient':
      return <Badge variant="secondary" className="text-xs">Incomplete</Badge>;
  }
};

export const ClinicalAIComparisonPanel = ({
  clinicalVitals,
  aiVitals,
  className,
}: ClinicalAIComparisonPanelProps) => {
  const metrics: ComparisonMetric[] = [
    {
      label: 'Heart Rate',
      icon: <Heart className="h-4 w-4" />,
      clinicalValue: clinicalVitals.heartRate,
      aiValue: aiVitals.heartRate,
      unit: 'bpm',
      tolerance: 10,
    },
    {
      label: 'SpO2',
      icon: <Droplets className="h-4 w-4" />,
      clinicalValue: clinicalVitals.oxygenSaturation,
      aiValue: aiVitals.spo2,
      unit: '%',
      tolerance: 3,
    },
    {
      label: 'Respiratory Rate',
      icon: <Wind className="h-4 w-4" />,
      clinicalValue: clinicalVitals.respiratoryRate,
      aiValue: aiVitals.respiratoryRate,
      unit: 'bpm',
      tolerance: 15,
    },
    {
      label: 'Temperature',
      icon: <Thermometer className="h-4 w-4" />,
      clinicalValue: clinicalVitals.temperature ? Number(clinicalVitals.temperature) : null,
      aiValue: aiVitals.temperature,
      unit: '°C',
      tolerance: 2,
    },
  ];

  const formatValue = (value: number | null, unit: string) => {
    if (value === null) return '—';
    return `${value}${unit}`;
  };

  const formatTimestamp = (date: string | null) => {
    if (!date) return 'No data';
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  };

  // Calculate overall concordance
  const concordantCount = metrics.filter(m => getConcordanceStatus(m.clinicalValue, m.aiValue, m.tolerance) === 'concordant').length;
  const totalWithData = metrics.filter(m => m.clinicalValue !== null && m.aiValue !== null).length;
  const overallConcordance = totalWithData > 0 ? Math.round((concordantCount / totalWithData) * 100) : 0;

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Scale className="h-4 w-4 text-primary" />
            Clinical vs AI Comparison
          </CardTitle>
          <Badge 
            variant={overallConcordance >= 75 ? "default" : overallConcordance >= 50 ? "secondary" : "outline"}
            className="text-xs"
          >
            {totalWithData > 0 ? `${overallConcordance}% aligned` : 'Awaiting data'}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Multi-modal signal comparison for validation
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Timestamp comparison */}
        <div className="grid grid-cols-2 gap-4 p-3 bg-muted/20 rounded-lg text-xs">
          <div>
            <span className="text-muted-foreground">Last Clinical Reading</span>
            <p className="font-medium">{formatTimestamp(clinicalVitals.lastUpdated)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Latest AI Estimate</span>
            <p className="font-medium">{formatTimestamp(aiVitals.lastUpdated)}</p>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium pb-1 border-b border-border/30">
            <span className="col-span-4">Metric</span>
            <span className="col-span-3 text-center">Clinical</span>
            <span className="col-span-3 text-center">AI Est.</span>
            <span className="col-span-2 text-right">Status</span>
          </div>

          {metrics.map((metric, index) => {
            const status = getConcordanceStatus(metric.clinicalValue, metric.aiValue, metric.tolerance);
            return (
              <TooltipProvider key={index}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={cn(
                      "grid grid-cols-12 gap-2 text-xs py-2 px-2 rounded-lg cursor-help transition-colors",
                      status === 'concordant' && "bg-green-500/5",
                      status === 'discordant' && "bg-destructive/5"
                    )}>
                      <div className="col-span-4 flex items-center gap-2">
                        <span className={cn(
                          status === 'concordant' && "text-green-600",
                          status === 'discordant' && "text-destructive"
                        )}>
                          {metric.icon}
                        </span>
                        <span className="font-medium">{metric.label}</span>
                      </div>
                      <div className="col-span-3 text-center">
                        <Badge variant="outline" className="text-xs font-mono">
                          {formatValue(metric.clinicalValue, metric.unit)}
                        </Badge>
                      </div>
                      <div className="col-span-3 text-center">
                        <Badge variant="secondary" className="text-xs font-mono">
                          {formatValue(metric.aiValue, metric.unit)}
                        </Badge>
                      </div>
                      <div className="col-span-2 flex justify-end">
                        {getConcordanceBadge(status)}
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">
                      {status === 'concordant' && `Values align within ${metric.tolerance}% tolerance`}
                      {status === 'discordant' && `Values differ by more than ${metric.tolerance}%`}
                      {status === 'insufficient' && 'Missing data from one or both sources'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>

        {/* Confidence boost note */}
        {totalWithData > 0 && overallConcordance >= 75 && (
          <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
            <p className="text-xs text-green-700 dark:text-green-400">
              <Check className="h-3 w-3 inline mr-1" />
              Clinical readings corroborate AI estimates — confidence boosted
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground pt-2 italic">
          Comparison for observational context only — not for diagnostic purposes
        </p>
      </CardContent>
    </Card>
  );
};

export default ClinicalAIComparisonPanel;
