/**
 * Risk Indicators Section
 * 
 * Displays metabolic, cardiovascular, and neurological risk scores
 * from VitalFusion AI scans with interpretive guidance.
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, 
  Heart, 
  Brain, 
  Flame,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  Shield
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface RiskScores {
  cardiac?: number;
  metabolic?: number;
  stress?: number;
  overall?: number;
  [key: string]: number | undefined;
}

interface RiskIndicatorsSectionProps {
  riskScores: RiskScores;
}

interface RiskIndicator {
  key: string;
  label: string;
  description: string;
  interpretation: string;
  icon: React.ReactNode;
  thresholds: { low: number; moderate: number; high: number };
}

const RISK_INDICATORS: RiskIndicator[] = [
  {
    key: 'cardiac',
    label: 'Cardiovascular Risk',
    description: 'Composite score based on heart rate, blood pressure, and HRV patterns',
    interpretation: '<20 = Low Risk, 20-40 = Moderate, 40-60 = Elevated, >60 = High Risk',
    icon: <Heart className="w-4 h-4" />,
    thresholds: { low: 20, moderate: 40, high: 60 }
  },
  {
    key: 'metabolic',
    label: 'Metabolic Risk',
    description: 'Based on HbA1c, blood glucose, cholesterol, and metabolic biomarkers',
    interpretation: '<25 = Optimal, 25-45 = Monitor, 45-65 = Elevated, >65 = High Risk',
    icon: <Flame className="w-4 h-4" />,
    thresholds: { low: 25, moderate: 45, high: 65 }
  },
  {
    key: 'stress',
    label: 'Autonomic Stress',
    description: 'Measures sympathetic/parasympathetic balance from HRV and vital patterns',
    interpretation: '<30 = Relaxed, 30-50 = Normal, 50-70 = Elevated Stress, >70 = High Stress',
    icon: <Brain className="w-4 h-4" />,
    thresholds: { low: 30, moderate: 50, high: 70 }
  },
  {
    key: 'overall',
    label: 'Overall Health Risk',
    description: 'Weighted composite of all risk factors adjusted for age and baseline',
    interpretation: '<25 = Excellent, 25-40 = Good, 40-55 = Fair, >55 = Needs Attention',
    icon: <Activity className="w-4 h-4" />,
    thresholds: { low: 25, moderate: 40, high: 55 }
  }
];

const getRiskLevel = (value: number, thresholds: { low: number; moderate: number; high: number }) => {
  if (value < thresholds.low) return 'low';
  if (value < thresholds.moderate) return 'moderate';
  if (value < thresholds.high) return 'elevated';
  return 'high';
};

const RISK_COLORS = {
  low: {
    bg: 'bg-green-500',
    text: 'text-green-700 dark:text-green-400',
    badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    label: 'Low'
  },
  moderate: {
    bg: 'bg-united-gold',
    text: 'text-united-gold dark:text-yellow-400',
    badge: 'bg-united-gold-muted text-united-gold dark:bg-yellow-900 dark:text-yellow-300',
    label: 'Moderate'
  },
  elevated: {
    bg: 'bg-orange-500',
    text: 'text-orange-700 dark:text-orange-400',
    badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    label: 'Elevated'
  },
  high: {
    bg: 'bg-red-500',
    text: 'text-red-700 dark:text-red-400',
    badge: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    label: 'High'
  }
};

export function RiskIndicatorsSection({ riskScores }: RiskIndicatorsSectionProps) {
  // Check if we have any risk scores to display
  const hasRiskData = Object.values(riskScores).some(v => v !== undefined && v > 0);
  
  if (!hasRiskData) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Section Preamble - United Airlines Style */}
      <div className="bg-united-blue-muted/50 border border-united-navy/20 rounded-lg p-3 sm:p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-united-navy mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-united-navy dark:text-white flex items-center gap-2">
              VitalFusion AI Risk Assessment
              <AIIndicatorBadge />
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              These risk indicators are derived from your VitalFusion AI scan using proprietary algorithms 
              that analyze cardiovascular patterns, metabolic biomarkers, and autonomic nervous system signals. 
              Lower scores indicate better health outcomes.
            </p>
            <p className="text-xs text-muted-foreground/80 italic mt-2 border-l-2 border-united-gold/50 pl-2">
              <span className="font-medium">Clinical Note:</span> Risk scores are screening tools and should be 
              interpreted alongside clinical evaluation. Consult your healthcare provider for personalized guidance.
            </p>
          </div>
        </div>
      </div>

      {/* Risk Indicators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {RISK_INDICATORS.map((indicator) => {
          const value = riskScores[indicator.key];
          if (value === undefined) return null;
          
          const riskLevel = getRiskLevel(value, indicator.thresholds);
          const colors = RISK_COLORS[riskLevel];
          
          return (
            <Card key={indicator.key} className="overflow-hidden">
              <CardHeader className="pb-2 px-3 sm:px-4 pt-3 sm:pt-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <span className={cn("p-1 rounded", colors.badge)}>
                      {indicator.icon}
                    </span>
                    {indicator.label}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1">
                  <Shield className="h-2.5 w-2.5 text-united-navy/70" />
                  Estimated Score (AI Indicator)
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 space-y-3">
                {/* Value and Badge */}
                <div className="flex items-center justify-between">
                  <div className={cn("text-2xl sm:text-3xl font-bold", colors.text)}>
                    {Math.round(value)}
                    <span className="text-xs font-normal text-muted-foreground ml-1">%</span>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px]", colors.badge)}>
                    {colors.label} Risk
                  </Badge>
                </div>
                
                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full transition-all", colors.bg)}
                      style={{ width: `${Math.min(100, value)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] text-muted-foreground">
                    <span>Low</span>
                    <span>High</span>
                  </div>
                </div>
                
                {/* Description */}
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {indicator.description}
                </p>

                {/* Interpretation */}
                <div className="pt-2 border-t border-border/50">
                  <div className="flex items-start gap-1">
                    <Info className="w-3 h-3 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <p className="text-[9px] text-muted-foreground/80 italic">
                      {indicator.interpretation}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AIDisclaimerBanner compact className="mt-2" />
    </div>
  );
}