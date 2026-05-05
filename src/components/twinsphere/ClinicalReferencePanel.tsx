/**
 * ClinicalReferencePanel Component
 * Shows clinical reference metadata with patient values for context
 * No diagnostic or prescriptive outputs
 */

import { FileText, BookOpen, Info, ExternalLink, Check, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ClinicalBloodWork, ClinicalVitalSigns } from '@/hooks/useTwinSphereHealthData';

interface ReferenceRange {
  metric: string;
  normalRange: string;
  unit: string;
  source: string;
  patientValue?: number | null;
}

interface ClinicalReferencePanelProps {
  referenceRanges?: ReferenceRange[];
  clinicalBloodWork?: ClinicalBloodWork;
  clinicalVitals?: ClinicalVitalSigns;
  lastReviewDate?: Date | string;
  referenceVersion?: string;
  className?: string;
}

const checkValueInRange = (value: number | null, rangeStr: string): 'normal' | 'attention' | 'unknown' => {
  if (value === null) return 'unknown';
  
  // Parse range string like "60-100", "<120", "95-100"
  if (rangeStr.startsWith('<')) {
    const max = parseFloat(rangeStr.slice(1));
    return value < max ? 'normal' : 'attention';
  }
  if (rangeStr.startsWith('>')) {
    const min = parseFloat(rangeStr.slice(1));
    return value > min ? 'normal' : 'attention';
  }
  if (rangeStr.includes('-')) {
    const [min, max] = rangeStr.split('-').map(parseFloat);
    return value >= min && value <= max ? 'normal' : 'attention';
  }
  return 'unknown';
};

const getStatusBadge = (status: 'normal' | 'attention' | 'unknown') => {
  switch (status) {
    case 'normal':
      return <Check className="h-3 w-3 text-green-500" />;
    case 'attention':
      return <AlertCircle className="h-3 w-3 text-amber-500" />;
    default:
      return null;
  }
};

export const ClinicalReferencePanel = ({
  referenceRanges,
  clinicalBloodWork,
  clinicalVitals,
  lastReviewDate,
  referenceVersion = '2024.1',
  className,
}: ClinicalReferencePanelProps) => {
  // Build reference ranges with patient values
  const buildReferenceRanges = (): ReferenceRange[] => {
    const ranges: ReferenceRange[] = [
      { 
        metric: 'Heart Rate (Resting)', 
        normalRange: '60-100', 
        unit: 'bpm', 
        source: 'AHA',
        patientValue: clinicalVitals?.heartRate ?? null,
      },
      { 
        metric: 'SpO2', 
        normalRange: '95-100', 
        unit: '%', 
        source: 'WHO',
        patientValue: clinicalVitals?.oxygenSaturation ?? null,
      },
      { 
        metric: 'Blood Pressure (Sys)', 
        normalRange: '<120', 
        unit: 'mmHg', 
        source: 'AHA',
        patientValue: clinicalVitals?.bloodPressureSystolic ?? null,
      },
      { 
        metric: 'Fasting Glucose', 
        normalRange: '70-100', 
        unit: 'mg/dL', 
        source: 'ADA',
        patientValue: clinicalBloodWork?.glucoseLevel ? Number(clinicalBloodWork.glucoseLevel) : null,
      },
      { 
        metric: 'Total Cholesterol', 
        normalRange: '<200', 
        unit: 'mg/dL', 
        source: 'AHA',
        patientValue: clinicalBloodWork?.totalCholesterol ? Number(clinicalBloodWork.totalCholesterol) : null,
      },
      { 
        metric: 'HbA1c', 
        normalRange: '<5.7', 
        unit: '%', 
        source: 'ADA',
        patientValue: clinicalBloodWork?.a1c ? Number(clinicalBloodWork.a1c) : null,
      },
    ];
    return ranges;
  };

  const displayRanges = referenceRanges || buildReferenceRanges();
  const reviewDate = lastReviewDate 
    ? new Date(lastReviewDate).toLocaleDateString()
    : 'Dec 2024';

  const hasPatientData = displayRanges.some(r => r.patientValue !== null);

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            Clinical Reference
          </CardTitle>
          <div className="flex items-center gap-2">
            {hasPatientData && (
              <Badge variant="default" className="text-xs bg-green-500/10 text-green-600 border-green-500/30">
                With Values
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">
              v{referenceVersion}
            </Badge>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Reference metadata • Last reviewed: {reviewDate}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Reference Ranges Table */}
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground font-medium pb-1 border-b border-border/30">
            <span className="col-span-4">Metric</span>
            <span className="col-span-3 text-right">Normal Range</span>
            <span className="col-span-3 text-right">Your Value</span>
            <span className="col-span-2 text-right">Source</span>
          </div>
          
          {displayRanges.map((ref, index) => {
            const status = checkValueInRange(ref.patientValue ?? null, ref.normalRange);
            return (
              <div 
                key={index}
                className={cn(
                  "grid grid-cols-12 gap-2 text-xs py-1.5 px-1 rounded border-b border-border/20 last:border-0 transition-colors",
                  status === 'normal' && "bg-green-500/5",
                  status === 'attention' && "bg-amber-500/5"
                )}
              >
                <span className="col-span-4 text-foreground truncate flex items-center gap-1">
                  {getStatusBadge(status)}
                  {ref.metric}
                </span>
                <span className="col-span-3 text-right text-muted-foreground">
                  {ref.normalRange} {ref.unit}
                </span>
                <span className={cn(
                  "col-span-3 text-right font-medium",
                  status === 'normal' && "text-green-600",
                  status === 'attention' && "text-amber-600",
                  status === 'unknown' && "text-muted-foreground"
                )}>
                  {ref.patientValue !== null ? `${ref.patientValue} ${ref.unit}` : '—'}
                </span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="col-span-2 text-right text-primary cursor-help">
                        {ref.source}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        Source: {ref.source} Guidelines
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            );
          })}
        </div>

        <Separator className="my-2" />

        {/* Disclaimer */}
        <div className="flex items-start gap-2 p-2 bg-muted/30 rounded-lg">
          <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              Reference ranges are population-level metadata for observational context only.
            </p>
            <p className="text-xs text-muted-foreground font-medium">
              No diagnostic or prescriptive interpretation provided.
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground italic">
          Consult healthcare provider for interpretation
        </p>
      </CardContent>
    </Card>
  );
};

export default ClinicalReferencePanel;
