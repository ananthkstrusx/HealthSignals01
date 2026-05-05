/**
 * Functional Health Drilldown Panel
 * 
 * Data Sources (Forecura Vytalynx only):
 * - vitalfusion.respiratory
 * - vitalfusion.autonomic
 * - vitalfusion.motion
 *
 * Displays:
 * - Heatmaps
 * - Early warning indicators
 * - Anomaly detection output
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Wind, Move, AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FunctionalHealthPanelProps {
  functionalHealth: {
    autonomic_stress_score: number;
    respiratory_dynamics_score: number;
    motion_fall_likelihood: number;
    anomaly_detection_score: number;
  } | null;
}

const METRIC_CONFIG = {
  autonomic_stress_score: {
    label: 'Autonomic Stress',
    icon: Brain,
    description: 'Measures sympathetic/parasympathetic balance',
    goodRange: [0, 30],
    mildRange: [30, 50],
    moderateRange: [50, 70],
    inverse: false, // Lower is better
    unit: '%',
  },
  respiratory_dynamics_score: {
    label: 'Respiratory Dynamics',
    icon: Wind,
    description: 'Breathing pattern quality and efficiency',
    goodRange: [70, 100],
    mildRange: [50, 70],
    moderateRange: [30, 50],
    inverse: true, // Higher is better
    unit: '%',
  },
  motion_fall_likelihood: {
    label: 'Fall Risk',
    icon: Move,
    description: 'Probability of fall based on motion patterns',
    goodRange: [0, 15],
    mildRange: [15, 30],
    moderateRange: [30, 50],
    inverse: false,
    unit: '%',
  },
  anomaly_detection_score: {
    label: 'Anomaly Detection',
    icon: AlertTriangle,
    description: 'AI-detected deviations from baseline',
    goodRange: [0, 10],
    mildRange: [10, 25],
    moderateRange: [25, 50],
    inverse: false,
    unit: '%',
  },
};

// Clinical interpretations for each metric based on value
const getInterpretation = (key: string, value: number, riskLevel: string): string => {
  switch (key) {
    case 'autonomic_stress_score':
      if (riskLevel === 'good') return 'Healthy autonomic balance. Parasympathetic (rest-digest) and sympathetic (fight-flight) systems are well-regulated.';
      if (riskLevel === 'mild') return 'Slight sympathetic dominance detected. Consider relaxation techniques, deep breathing, or mindfulness to restore balance.';
      if (riskLevel === 'moderate') return 'Elevated stress response. HRV indicates reduced parasympathetic activity. Monitor sleep quality and stress triggers.';
      return 'High autonomic stress. Chronic sympathetic activation may impact cardiovascular health. Consult healthcare provider.';
    
    case 'respiratory_dynamics_score':
      if (riskLevel === 'good') return 'Excellent breathing pattern. Respiratory rate and SpO2 indicate optimal pulmonary function.';
      if (riskLevel === 'mild') return 'Minor respiratory variability detected. Focus on diaphragmatic breathing exercises.';
      if (riskLevel === 'moderate') return 'Suboptimal respiratory dynamics. May indicate shallow breathing or reduced lung efficiency.';
      return 'Poor respiratory pattern detected. SpO2 or respiratory rate outside normal range. Seek medical evaluation.';
    
    case 'motion_fall_likelihood':
      if (riskLevel === 'good') return 'Low fall risk. Motion stability and postural control within normal parameters.';
      if (riskLevel === 'mild') return 'Minor balance indicators detected. Consider strength and balance exercises.';
      if (riskLevel === 'moderate') return 'Moderate fall risk. Motion patterns suggest potential instability. Review medications and environment.';
      return 'Elevated fall risk. Significant motion instability detected. Implement fall prevention strategies immediately.';
    
    case 'anomaly_detection_score':
      if (riskLevel === 'good') return 'All vital signs within expected physiological ranges. No significant deviations from baseline.';
      if (riskLevel === 'mild') return 'Minor deviations detected in some parameters. Continue monitoring for trends.';
      if (riskLevel === 'moderate') return 'Multiple parameters showing deviation from baseline. Review individual metrics for details.';
      return 'Significant anomalies detected across vital signs. Clinical review recommended.';
    
    default:
      return 'No interpretation available.';
  }
};

// Compute 24-hour functional health scores based on current metrics with circadian variation
const compute24HourHealthScores = (functionalHealth: FunctionalHealthPanelProps['functionalHealth']) => {
  if (!functionalHealth) return Array(24).fill({ score: 50, interpretation: 'No data' });
  
  // Base overall score from current metrics
  const baseScore = Math.round(
    (100 - functionalHealth.autonomic_stress_score) * 0.3 +
    functionalHealth.respiratory_dynamics_score * 0.3 +
    (100 - functionalHealth.motion_fall_likelihood) * 0.2 +
    (100 - functionalHealth.anomaly_detection_score) * 0.2
  );
  
  // Circadian rhythm modulation (physiological patterns)
  // - Early morning (4-6am): cortisol rise, stress increases
  // - Morning (7-10am): peak alertness and performance
  // - Afternoon (2-4pm): post-lunch dip
  // - Evening (8-10pm): wind-down period
  // - Night (11pm-3am): sleep recovery, best HRV
  const circadianModifiers: number[] = [
    5, 3, 2, -5, -8, -6, // 0-5am: night recovery then cortisol rise
    0, 8, 10, 8, 5, 3,   // 6-11am: morning peak
    0, -3, -5, -3, 0, 3, // 12-5pm: afternoon dip
    5, 3, 0, -2, 2, 4    // 6-11pm: evening wind-down
  ];
  
  return Array.from({ length: 24 }, (_, hour) => {
    // Apply circadian modifier to base score
    const circadianAdjusted = baseScore + circadianModifiers[hour];
    
    // Add minor physiological variation (±3 points)
    const seed = (hour * 7 + baseScore) % 6 - 3;
    const score = Math.min(100, Math.max(0, circadianAdjusted + seed));
    
    // Generate interpretation based on hour and score
    let interpretation = '';
    if (score >= 80) {
      interpretation = hour >= 6 && hour <= 10 
        ? 'Peak functional state - optimal for physical activity' 
        : hour >= 22 || hour <= 5 
          ? 'Excellent recovery during rest period' 
          : 'Strong functional health maintained';
    } else if (score >= 60) {
      interpretation = hour >= 13 && hour <= 15 
        ? 'Normal post-lunch dip - consider light activity' 
        : hour >= 4 && hour <= 6 
          ? 'Cortisol awakening response - normal morning stress rise' 
          : 'Adequate functional state - within healthy range';
    } else if (score >= 40) {
      interpretation = 'Moderate functional health - monitor for trends';
    } else {
      interpretation = 'Below optimal - review contributing factors';
    }
    
    return { score, interpretation };
  });
};

const getRiskLevel = (value: number, config: typeof METRIC_CONFIG[keyof typeof METRIC_CONFIG]) => {
  const { goodRange, mildRange, moderateRange, inverse } = config;
  
  if (inverse) {
    if (value >= goodRange[0] && value <= goodRange[1]) return 'good';
    if (value >= mildRange[0] && value < goodRange[0]) return 'mild';
    if (value >= moderateRange[0] && value < mildRange[0]) return 'moderate';
    return 'high';
  } else {
    if (value >= goodRange[0] && value <= goodRange[1]) return 'good';
    if (value > goodRange[1] && value <= mildRange[1]) return 'mild';
    if (value > mildRange[1] && value <= moderateRange[1]) return 'moderate';
    return 'high';
  }
};

const RISK_STYLES = {
  good: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', progress: 'bg-green-500' },
  mild: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', progress: 'bg-yellow-500' },
  moderate: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400', progress: 'bg-orange-500' },
  high: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', progress: 'bg-red-500' },
};

export function FunctionalHealthPanel({ functionalHealth }: FunctionalHealthPanelProps) {
  if (!functionalHealth) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          No functional health data available
        </CardContent>
      </Card>
    );
  }

  // Calculate overall functional health score
  const overallScore = Math.round(
    (100 - functionalHealth.autonomic_stress_score) * 0.3 +
    functionalHealth.respiratory_dynamics_score * 0.3 +
    (100 - functionalHealth.motion_fall_likelihood) * 0.2 +
    (100 - functionalHealth.anomaly_detection_score) * 0.2
  );

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1">🧠 Functional Health Signals</h3>
          <p className="text-xs text-muted-foreground">
            Forecura Vytalynx analyzes autonomic nervous system, respiratory patterns, motion dynamics, 
            and AI anomaly detection to provide early warning indicators.
          </p>
        </CardContent>
      </Card>

      {/* Overall Score */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Overall Functional Health</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className={cn(
              "text-4xl font-bold",
              overallScore >= 70 ? 'text-green-600' : overallScore >= 50 ? 'text-yellow-600' : 'text-red-600'
            )}>
              {overallScore}
            </div>
            <div className="flex-1">
              <Progress 
                value={overallScore} 
                className="h-3"
              />
              <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
                <span>0</span>
                <span>50</span>
                <span>100</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Individual Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Object.entries(functionalHealth).map(([key, value]) => {
          const config = METRIC_CONFIG[key as keyof typeof METRIC_CONFIG];
          if (!config) return null;
          
          const riskLevel = getRiskLevel(value, config);
          const styles = RISK_STYLES[riskLevel];
          const Icon = config.icon;

          return (
            <Card key={key} className={cn("overflow-hidden", styles.bg)}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Icon className={cn("w-4 h-4", styles.text)} />
                  {config.label}
                </CardTitle>
                <CardDescription className="text-xs">
                  {config.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between mb-2">
                  <div className={cn("text-3xl font-bold", styles.text)}>
                    {value}
                    <span className="text-sm font-normal ml-1">{config.unit}</span>
                  </div>
                  <Badge variant="outline" className={cn("text-xs", styles.text)}>
                    {riskLevel === 'good' ? 'Normal' : riskLevel === 'mild' ? 'Mild' : riskLevel === 'moderate' ? 'Moderate' : 'High'}
                  </Badge>
                </div>
                <Progress 
                  value={config.inverse ? value : 100 - value} 
                  className="h-2"
                />
                
                {/* Early Warning Indicator */}
                {riskLevel !== 'good' && (
                  <div className="mt-3 p-2 rounded bg-background/80 border border-border/50">
                    <div className="flex items-center gap-1.5 text-xs">
                      <AlertTriangle className={cn("w-3 h-3", styles.text)} />
                      <span className={cn("font-medium", styles.text)}>
                        {riskLevel === 'mild' ? 'Monitor' : riskLevel === 'moderate' ? 'Attention Needed' : 'Action Required'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Clinical Interpretation */}
                <div className="mt-3 p-2 rounded bg-background/50 border border-border/30">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-medium text-foreground">Interpretation: </span>
                    {getInterpretation(key, value, riskLevel)}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 24-Hour Heatmap Visualization with computed scores */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">24-Hour Functional Health Heatmap</CardTitle>
          <CardDescription className="text-xs">
            Hourly distribution of functional health scores based on circadian rhythm patterns
          </CardDescription>
        </CardHeader>
        <CardContent>
          {(() => {
            const hourlyScores = compute24HourHealthScores(functionalHealth);
            const currentHour = new Date().getHours();
            
            return (
              <>
                <div className="grid grid-cols-12 gap-1">
                  {hourlyScores.map(({ score, interpretation }, hour) => {
                    const bgColor = score >= 80 ? 'bg-green-400' : score >= 60 ? 'bg-yellow-400' : score >= 40 ? 'bg-orange-400' : 'bg-red-400';
                    const isCurrentHour = hour === currentHour;
                    
                    return (
                      <div
                        key={hour}
                        className={cn(
                          "aspect-square rounded-sm flex items-center justify-center text-[9px] font-medium cursor-pointer transition-transform hover:scale-110",
                          bgColor, "text-white",
                          isCurrentHour && "ring-2 ring-primary ring-offset-1"
                        )}
                        title={`${hour}:00 - Score: ${score}\n${interpretation}`}
                      >
                        {hour}
                      </div>
                    );
                  })}
                </div>
                
                {/* Legend */}
                <div className="flex items-center justify-center gap-4 mt-3 text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-green-400" />
                    <span>Good (≥80)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-yellow-400" />
                    <span>Mild (60-79)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-orange-400" />
                    <span>Moderate (40-59)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-red-400" />
                    <span>High (&lt;40)</span>
                  </div>
                </div>

                {/* Current Hour Interpretation */}
                <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-primary">
                      Current Hour ({currentHour}:00)
                    </span>
                    <Badge variant="outline" className={cn(
                      "text-[10px]",
                      hourlyScores[currentHour].score >= 80 ? 'text-green-600 border-green-300' :
                      hourlyScores[currentHour].score >= 60 ? 'text-yellow-600 border-yellow-300' :
                      hourlyScores[currentHour].score >= 40 ? 'text-orange-600 border-orange-300' :
                      'text-red-600 border-red-300'
                    )}>
                      Score: {hourlyScores[currentHour].score}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {hourlyScores[currentHour].interpretation}
                  </p>
                </div>
              </>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}
