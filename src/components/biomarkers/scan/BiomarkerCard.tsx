
import React, { useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { RedFlagIndicator } from '../RedFlagIndicator';
import { useRedFlags } from '@/hooks/biomarkers/useRedFlags';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { getRiskGrade, getRiskColor } from '@/utils/biomarkerRanges';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from 'lucide-react';
import { getMetricExplanation } from '@/utils/metricExplanations';

interface BiomarkerCardProps {
  title: string;
  value: number | string | null | undefined;
  unit: string;
  status: 'normal' | 'elevated' | 'high' | 'low' | 'critical' | 'unknown';
  interpretation: string;
  readingId?: string;
  parameterType?: 'vital' | 'biomarker' | 'risk';
  detailed?: boolean;
  age?: number;
  gender?: 'male' | 'female';
  isFlagged?: boolean;
  luxImpact?: {
    luxAdjustedConfidence: number;
    impactLevel: 'none' | 'low' | 'moderate' | 'high' | 'severe';
  };
  calibrationDeviation?: {
    deviationPercent: number;
    requiresLabCheck: boolean;
    calibratedValue: number;
  };
}

export const BiomarkerCard: React.FC<BiomarkerCardProps> = ({
  title,
  value,
  unit,
  status,
  interpretation,
  readingId,
  parameterType = 'biomarker',
  detailed = false,
  age,
  gender,
  isFlagged: propIsFlagged,
  luxImpact,
  calibrationDeviation
}) => {
  const { user } = useAuth();
  const { isParameterFlagged, getParameterFlag, getRedFlags } = useRedFlags(user?.id);
  
  // Handle null/undefined/NaN values
  const isValidValue = value !== null && value !== undefined && 
    (typeof value === 'string' || !isNaN(value));
  const displayValue = isValidValue ? value : '--';
  const displayStatus = isValidValue ? status : 'unknown';
  const displayInterpretation = isValidValue ? interpretation : 'Awaiting data';
  
  const parameterKey = title.toLowerCase().replace(/\s+/g, '_');
  const isFlagged = propIsFlagged !== undefined ? propIsFlagged : (readingId ? isParameterFlagged(parameterKey, readingId) : false);
  const flag = readingId ? getParameterFlag(parameterKey, readingId) : null;

  // Refresh red flags when component mounts or readingId changes
  useEffect(() => {
    if (readingId) {
      getRedFlags(readingId);
    }
  }, [readingId, getRedFlags]);

  const getStatusStyles = () => {
    // Enhanced Red Flag Risk Assessment with Green/Amber/Red grading
    const numericValue = typeof value === 'number' ? value : parseFloat(String(value));
    const riskGrade = isNaN(numericValue) ? 'green' : getRiskGrade(numericValue, parameterKey, parameterType || 'biomarker');
    const isAbnormal = isFlagged || (status !== 'normal' && status !== 'unknown');
    
    // Check if interpretation indicates risk or low values
    const interpretationLower = interpretation.toLowerCase();
    const hasRiskInInterpretation = interpretationLower.includes('risk') || 
                                     interpretationLower.includes('abnormal') ||
                                     interpretationLower.includes('reduced');
    const isLowWithRisk = (interpretationLower.includes('low') && interpretationLower.includes('risk')) ||
                          interpretationLower.includes('low hrv');
    
    // CRITICAL: If interpretation says "Low" + "Risk", it MUST be RED FLAG
    if (isLowWithRisk || (status === 'low' && hasRiskInInterpretation)) {
      return {
        cardClass: 'bg-red-50 border-red-200 border-2',
        textColor: 'text-red-700',
        valueColor: 'text-red-600 font-bold',
        badge: 'destructive',
        riskBadge: 'RED FLAG'
      };
    }
    
    // Apply risk-based color grading
    if (riskGrade === 'red' || status === 'high' || status === 'critical') {
      return {
        cardClass: 'bg-red-50 border-red-200 border-2',
        textColor: 'text-red-700',
        valueColor: 'text-red-600 font-bold',
        badge: 'destructive',
        riskBadge: 'RED FLAG'
      };
    }
    
    if (riskGrade === 'amber' || status === 'elevated') {
      return {
        cardClass: 'bg-amber-50 border-amber-200 border-2',
        textColor: 'text-amber-700',
        valueColor: 'text-amber-600 font-bold',
        badge: 'destructive',
        riskBadge: 'AMBER RISK'
      };
    }
    
    if (status === 'low') {
      return {
        cardClass: 'bg-amber-50 border-amber-200 border-2',
        textColor: 'text-amber-700',
        valueColor: 'text-amber-600 font-bold',
        badge: 'destructive',
        riskBadge: 'AMBER RISK'
      };
    }
    
    if (status === 'normal' || riskGrade === 'green') {
      return {
        cardClass: 'bg-green-50 border-green-200 border-2',
        textColor: 'text-green-700',
        valueColor: 'text-green-600',
        badge: 'default',
        riskBadge: 'GREEN'
      };
    }
    
    return {
      cardClass: isAbnormal ? 'bg-red-50 border-red-200 border-2' : 'bg-gray-50 border-gray-200 border-2',
      textColor: isAbnormal ? 'text-red-700' : 'text-gray-700',
      valueColor: isAbnormal ? 'text-red-600 font-bold' : 'text-gray-600',
      badge: isAbnormal ? 'destructive' : 'outline',
      riskBadge: isAbnormal ? 'ABNORMAL' : 'NORMAL'
    };
  };

  const styles = getStatusStyles();
  
  // Get medical explanation for tooltip
  const explanation = getMetricExplanation(parameterKey, parameterType);

  return (
    <Card className={`${styles.cardClass} transition-all duration-200 hover:shadow-md`}>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start justify-between mb-2 sm:mb-3 gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
            <h3 className={`text-xs sm:text-sm font-medium ${styles.textColor} break-words leading-tight`}>{title}</h3>
            {explanation && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-400 hover:text-gray-600 cursor-help flex-shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-[280px] sm:max-w-sm p-3 sm:p-4 bg-white border-2 border-gray-200 shadow-lg z-50">
                    <div className="space-y-1.5 sm:space-y-2">
                      <h4 className="font-semibold text-xs sm:text-sm text-gray-900">{explanation.name}</h4>
                      <p className="text-[10px] sm:text-xs text-gray-700 leading-relaxed">{explanation.description}</p>
                      <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                        <p className="text-[10px] sm:text-xs font-medium text-gray-900">Normal Range:</p>
                        <p className="text-[10px] sm:text-xs text-gray-700">{explanation.normalRange}</p>
                      </div>
                      <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                        <p className="text-[10px] sm:text-xs font-medium text-gray-900">Clinical Significance:</p>
                        <p className="text-[10px] sm:text-xs text-gray-700 leading-relaxed">{explanation.clinicalSignificance}</p>
                      </div>
                      <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                        <p className="text-[10px] sm:text-xs font-medium text-gray-900">What It Means:</p>
                        <p className="text-[10px] sm:text-xs text-gray-700 leading-relaxed">{explanation.whatItMeans}</p>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <Badge variant={styles.badge as "default" | "secondary" | "destructive" | "outline"} className="text-[10px] sm:text-xs whitespace-nowrap px-1.5 sm:px-2 py-0.5">
              {styles.riskBadge}
            </Badge>
            <RedFlagIndicator 
              isFlagged={isFlagged}
              flagReason={flag?.flag_reason}
              size="sm"
            />
          </div>
        </div>
        {/* Value with AI Estimate Tooltip */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-baseline space-x-1 mb-2 sm:mb-3 flex-wrap cursor-help">
                <span className={`text-xl sm:text-2xl font-bold ${styles.valueColor} break-all`}>
                  {displayValue === '--' ? '--' : (typeof displayValue === 'number' ? displayValue.toFixed(2) : displayValue)}
                </span>
                <span className={`text-xs sm:text-sm ${styles.textColor} opacity-75 break-words`}>{unit}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[280px] p-3 bg-[hsl(210,100%,13%)] text-white border border-[hsl(45,50%,52%)] shadow-lg">
              <p className="text-xs font-medium">AI Estimate – Not for Diagnosis</p>
              <p className="text-[10px] text-gray-300 mt-1">
                This value is AI-derived for screening purposes only. 
                Not a substitute for clinical laboratory testing.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <p className={`text-[10px] sm:text-xs ${styles.textColor} font-medium opacity-90 break-words leading-relaxed`}>{displayInterpretation}</p>
        
        {/* AI Estimate Disclaimer */}
        <p className="text-[9px] sm:text-[10px] text-muted-foreground italic mt-1.5">AI Estimate – Not for Diagnostics</p>
        
        {/* Calibration Deviation - Lab Check Badge */}
        {calibrationDeviation && calibrationDeviation.requiresLabCheck && (
          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-amber-200 bg-amber-50/50 -mx-3 sm:-mx-4 px-3 sm:px-4 pb-2 sm:pb-3 rounded-b-lg">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] sm:text-xs border-amber-500 bg-amber-100 text-amber-700 font-semibold">
                ⚠️ LAB CHECK
              </Badge>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <p className="text-[10px] sm:text-xs text-amber-700 mt-1.5 cursor-help">
                    Deviates {calibrationDeviation.deviationPercent}% from calibrated value ({calibrationDeviation.calibratedValue.toFixed(1)})
                  </p>
                </TooltipTrigger>
                <TooltipContent className="max-w-[280px] p-3 bg-white border-2 border-amber-200 shadow-lg">
                  <p className="text-xs text-gray-700">
                    Your estimated value differs significantly from your last calibrated/lab value. 
                    Consider verifying with a lab test for accuracy.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
        
        {/* Lighting Impact Indicator */}
        {luxImpact && luxImpact.impactLevel !== 'none' && (
          <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-medium text-gray-600">Lighting Impact:</span>
              <Badge 
                variant="outline" 
                className={`text-[10px] sm:text-xs ${
                  luxImpact.impactLevel === 'severe' ? 'border-red-600 text-red-600' :
                  luxImpact.impactLevel === 'high' ? 'border-orange-600 text-orange-600' :
                  luxImpact.impactLevel === 'moderate' ? 'border-yellow-600 text-yellow-600' :
                  'border-blue-600 text-blue-600'
                }`}
              >
                {luxImpact.impactLevel.toUpperCase()}
              </Badge>
            </div>
            <div className="mt-1 text-[10px] sm:text-xs text-gray-600">
              Confidence: {luxImpact.luxAdjustedConfidence}%
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
