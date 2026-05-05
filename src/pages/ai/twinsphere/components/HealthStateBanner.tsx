import { useTwinSphere } from "../context/useTwinSphere";
import { useTwinBaseline } from "../hooks/useTwinBaseline";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Shield, Zap, Droplets, Activity, Heart, Moon, Apple, Wind, FlaskConical, FileText, Cpu, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface HealthStateBannerProps {
  userName?: string;
  forecastMessage?: string;
}

interface Recommendation {
  id: string;
  text: string;
  icon: React.ReactNode;
  priority: number;
}

const getScoreColor = (score: number) => {
  if (score >= 80) return "text-teal-600 dark:text-teal-400";
  if (score >= 65) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
};

const getScoreRingColor = (score: number) => {
  if (score >= 80) return "stroke-teal-500";
  if (score >= 65) return "stroke-amber-500";
  return "stroke-rose-500";
};

const getStateConfig = (score: number) => {
  if (score >= 80) return { label: "Optimal", bg: "bg-teal-500/10", text: "text-teal-600 dark:text-teal-400" };
  if (score >= 65) return { label: "Monitoring", bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400" };
  return { label: "Attention Needed", bg: "bg-rose-500/10", text: "text-rose-600 dark:text-rose-400" };
};

// Circular progress ring component
function ScoreRing({ score, size = 80, strokeWidth = 6 }: { score: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-muted/30"
        />
        {/* Progress ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          className={cn("transition-all duration-500", getScoreRingColor(score))}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("text-xl font-bold", getScoreColor(score))}>
          {Math.round(score)}
        </span>
      </div>
    </div>
  );
}

// Generate dynamic recommendations based on actual data
function useTopRecommendations(twinState: ReturnType<typeof useTwinSphere>['twinState'], healthScore: number): Recommendation[] {
  return useMemo(() => {
    const recommendations: Recommendation[] = [];
    const { vitals, biomarkers, organSystems, respiratory } = twinState;

    // Heart rate based recommendations
    if (vitals?.heartRate) {
      if (vitals.heartRate > 90) {
        recommendations.push({
          id: 'hr-high',
          text: 'Practice deep breathing or relaxation exercises',
          icon: <Heart className="h-3.5 w-3.5 text-rose-500" />,
          priority: 85
        });
      } else if (vitals.heartRate < 55) {
        recommendations.push({
          id: 'hr-low',
          text: 'Consider light cardiovascular activity',
          icon: <Activity className="h-3.5 w-3.5 text-amber-500" />,
          priority: 70
        });
      }
    }

    // SpO2 based recommendations
    if (vitals?.spo2 && vitals.spo2 < 96) {
      recommendations.push({
        id: 'spo2',
        text: 'Focus on breathing exercises and fresh air',
        icon: <Wind className="h-3.5 w-3.5 text-sky-500" />,
        priority: 90
      });
    }

    // Blood pressure based
    if (vitals?.bloodPressure) {
      const systolic = typeof vitals.bloodPressure === 'object' 
        ? (vitals.bloodPressure as any).systolic 
        : null;
      if (systolic && systolic > 130) {
        recommendations.push({
          id: 'bp-high',
          text: 'Reduce sodium intake and prioritize relaxation',
          icon: <Heart className="h-3.5 w-3.5 text-rose-500" />,
          priority: 88
        });
      }
    }

    // HRV based
    if (vitals?.hrv) {
      const hrvValue = typeof vitals.hrv === 'number' ? vitals.hrv : (vitals.hrv as any)?.rmssd || (vitals.hrv as any)?.sdnn;
      if (hrvValue && hrvValue < 30) {
        recommendations.push({
          id: 'hrv-low',
          text: 'Prioritize quality sleep and stress management',
          icon: <Moon className="h-3.5 w-3.5 text-indigo-500" />,
          priority: 82
        });
      }
    }

    // Biomarker based recommendations
    if (biomarkers?.glucose) {
      if (biomarkers.glucose > 100) {
        recommendations.push({
          id: 'glucose-high',
          text: 'Limit refined carbs and increase fiber intake',
          icon: <Apple className="h-3.5 w-3.5 text-green-500" />,
          priority: 86
        });
      }
    }

    if (biomarkers?.hemoglobin) {
      if (biomarkers.hemoglobin < 12) {
        recommendations.push({
          id: 'hb-low',
          text: 'Include iron-rich foods in your diet',
          icon: <Apple className="h-3.5 w-3.5 text-red-500" />,
          priority: 84
        });
      }
    }

    // Respiratory based
    if (respiratory?.respiratoryRate) {
      if (respiratory.respiratoryRate > 20) {
        recommendations.push({
          id: 'rr-high',
          text: 'Practice diaphragmatic breathing techniques',
          icon: <Wind className="h-3.5 w-3.5 text-cyan-500" />,
          priority: 80
        });
      }
    }

    // Organ system based recommendations
    if (organSystems) {
      const systems = Object.entries(organSystems) as [string, { score: number; status: string }][];
      for (const [system, data] of systems) {
        if (data.score < 70) {
          if (system.toLowerCase().includes('cardio') || system.toLowerCase().includes('heart')) {
            recommendations.push({
              id: `organ-${system}`,
              text: 'Focus on light cardio and heart-healthy foods',
              icon: <Heart className="h-3.5 w-3.5 text-rose-500" />,
              priority: 75
            });
          } else if (system.toLowerCase().includes('respiratory') || system.toLowerCase().includes('lung')) {
            recommendations.push({
              id: `organ-${system}`,
              text: 'Avoid pollutants and practice breathing exercises',
              icon: <Wind className="h-3.5 w-3.5 text-sky-500" />,
              priority: 75
            });
          }
        }
      }
    }

    // Default recommendations based on health score
    if (recommendations.length === 0) {
      if (healthScore >= 80) {
        recommendations.push(
          { id: 'default-1', text: 'Maintain your excellent wellness routine', icon: <Activity className="h-3.5 w-3.5 text-teal-500" />, priority: 50 },
          { id: 'default-2', text: 'Stay hydrated throughout the day', icon: <Droplets className="h-3.5 w-3.5 text-blue-500" />, priority: 49 },
          { id: 'default-3', text: 'Continue regular physical activity', icon: <Heart className="h-3.5 w-3.5 text-rose-500" />, priority: 48 }
        );
      } else if (healthScore >= 65) {
        recommendations.push(
          { id: 'default-1', text: 'Focus on hydration and light activity', icon: <Droplets className="h-3.5 w-3.5 text-blue-500" />, priority: 60 },
          { id: 'default-2', text: 'Ensure 7-8 hours of quality sleep', icon: <Moon className="h-3.5 w-3.5 text-indigo-500" />, priority: 59 },
          { id: 'default-3', text: 'Include more whole foods in your diet', icon: <Apple className="h-3.5 w-3.5 text-green-500" />, priority: 58 }
        );
      } else {
        recommendations.push(
          { id: 'default-1', text: 'Consider scheduling a health check-up', icon: <Activity className="h-3.5 w-3.5 text-amber-500" />, priority: 70 },
          { id: 'default-2', text: 'Prioritize rest and recovery today', icon: <Moon className="h-3.5 w-3.5 text-indigo-500" />, priority: 69 },
          { id: 'default-3', text: 'Stay well hydrated and nourished', icon: <Droplets className="h-3.5 w-3.5 text-blue-500" />, priority: 68 }
        );
      }
    }

    // Always ensure hydration is considered if not already there
    if (!recommendations.some(r => r.id.includes('hydrat'))) {
      recommendations.push({
        id: 'hydration',
        text: 'Stay hydrated throughout the day',
        icon: <Droplets className="h-3.5 w-3.5 text-blue-500" />,
        priority: 55
      });
    }

    // Sort by priority and return top 3 unique
    const uniqueRecs = recommendations.filter((r, i, arr) => 
      arr.findIndex(x => x.text === r.text) === i
    );
    return uniqueRecs.sort((a, b) => b.priority - a.priority).slice(0, 3);
  }, [twinState, healthScore]);
}

export function HealthStateBanner({ userName, forecastMessage }: HealthStateBannerProps) {
  const { stabilityIndex, healthScore, twinState, hasRealOrganData } = useTwinSphere();
  const baseline = useTwinBaseline();
  
  // Use aggregated confidence from all data sources (Clinical, Diagnostic, Prescreening, Scans, EMR)
  const aggregatedConfidence = baseline.baselineConfidence; // 0-100 scale
  const displayModelConfidence = aggregatedConfidence; // Already 0-100
  
  // Confidence breakdown for tooltip
  const confidenceBreakdown = {
    clinical: baseline.clinicalContribution,
    diagnostic: baseline.diagnosticContribution,
    prescreening: baseline.prescreeningContribution,
    scans: baseline.scanBasedConfidence,
    emrBaseline: baseline.emrBaselineConfidence,
  };
  
  // Use safe defaults when no real data available
  const displayHealthScore = healthScore ?? 0;
  const displayStabilityIndex = stabilityIndex ?? 0;
  
  const stateConfig = hasRealOrganData ? getStateConfig(displayHealthScore) : { 
    label: "Awaiting Data", 
    bg: "bg-muted/50", 
    text: "text-muted-foreground" 
  };
  const topRecommendations = useTopRecommendations(twinState, displayHealthScore);

  // Show placeholder state when no real data
  if (!hasRealOrganData) {
    return (
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-slate-50 via-slate-50/30 to-slate-50/20 dark:from-slate-900 dark:via-slate-950/30 dark:to-slate-950/20 shadow-sm">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
            {/* Placeholder Ring */}
            <div className="flex items-center gap-4">
              <div className="relative" style={{ width: 80, height: 80 }}>
                <svg className="transform -rotate-90" width={80} height={80}>
                  <circle
                    cx={40}
                    cy={40}
                    r={34}
                    stroke="currentColor"
                    strokeWidth={6}
                    fill="none"
                    className="text-muted/30"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold text-muted-foreground">--</span>
                </div>
              </div>
              <div className="sm:hidden">
                <div className="text-sm font-medium text-muted-foreground">Health Score</div>
                <Badge className="mt-1 bg-muted/50 text-muted-foreground border-0">
                  Awaiting Data
                </Badge>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="hidden sm:block">
                  <div className="text-sm font-medium text-muted-foreground">Health Score</div>
                  <Badge className="mt-1 bg-muted/50 text-muted-foreground border-0">
                    Awaiting Data
                  </Badge>
                </div>
                
                <div className="h-8 w-px bg-border hidden sm:block" />
                
                {/* Stability Index Placeholder */}
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground/50" />
                  <div>
                    <div className="text-xs text-muted-foreground">Stability</div>
                    <div className="text-lg font-semibold text-muted-foreground">--</div>
                  </div>
                </div>

                <div className="h-8 w-px bg-border hidden sm:block" />

                {/* AI Confidence Placeholder */}
                <Badge 
                  variant="outline" 
                  className="gap-1 text-xs bg-background/50 backdrop-blur-sm border-muted"
                >
                  <Sparkles className="h-3 w-3 text-muted-foreground/50" />
                  AI Est. --%
                </Badge>
              </div>

              {/* Awaiting Data Message */}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-background/60 backdrop-blur-sm border border-muted">
                <Activity className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-xs font-medium text-muted-foreground mb-1.5">Getting Started</div>
                  <p className="text-sm text-muted-foreground">
                    Complete an AcuVital One scan to generate your personalized health score and AI-driven insights.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-0 bg-gradient-to-br from-slate-50 via-teal-50/30 to-cyan-50/20 dark:from-slate-900 dark:via-teal-950/30 dark:to-cyan-950/20 shadow-sm">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
          {/* Health Score Ring */}
          <div className="flex items-center gap-4">
            <ScoreRing score={displayHealthScore} size={80} strokeWidth={6} />
            <div className="sm:hidden">
              <div className="text-sm font-medium text-muted-foreground">Health Score</div>
              <Badge className={cn("mt-1", stateConfig.bg, stateConfig.text, "border-0")}>
                {stateConfig.label}
              </Badge>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 space-y-3">
            {/* Header Row */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="hidden sm:block">
                <div className="text-sm font-medium text-muted-foreground">Health Score</div>
                <Badge className={cn("mt-1", stateConfig.bg, stateConfig.text, "border-0")}>
                  {stateConfig.label}
                </Badge>
              </div>
              
              <div className="h-8 w-px bg-border hidden sm:block" />
              
              {/* Stability Index */}
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-teal-500" />
                <div>
                  <div className="text-xs text-muted-foreground">Stability</div>
                  <div className={cn("text-lg font-semibold", getScoreColor(displayStabilityIndex))}>
                    {Math.round(displayStabilityIndex)}
                  </div>
                </div>
              </div>

              <div className="h-8 w-px bg-border hidden sm:block" />

              {/* AI Confidence Badge with Tooltip */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge 
                      variant="outline" 
                      className="gap-1 text-xs bg-background/50 backdrop-blur-sm border-teal-200 dark:border-teal-800 cursor-help"
                    >
                      <Sparkles className="h-3 w-3 text-teal-500" />
                      Twin Est. {Math.round(displayModelConfidence)}%
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs">
                    <div className="space-y-2 text-xs">
                      <p className="font-medium">Confidence Breakdown</p>
                      <div className="space-y-1">
                        {confidenceBreakdown.scans > 0 && (
                          <div className="flex items-center gap-1.5">
                            <Cpu className="h-3 w-3 text-violet-500" />
                            <span>Scans: {confidenceBreakdown.scans.toFixed(1)}%</span>
                          </div>
                        )}
                        {confidenceBreakdown.emrBaseline > 0 && (
                          <div className="flex items-center gap-1.5">
                            <FlaskConical className="h-3 w-3 text-emerald-500" />
                            <span>Lab Baselines: {confidenceBreakdown.emrBaseline.toFixed(1)}%</span>
                          </div>
                        )}
                        {confidenceBreakdown.clinical > 0 && (
                          <div className="flex items-center gap-1.5">
                            <Stethoscope className="h-3 w-3 text-blue-500" />
                            <span>Clinical: {confidenceBreakdown.clinical.toFixed(1)}%</span>
                          </div>
                        )}
                        {confidenceBreakdown.diagnostic > 0 && (
                          <div className="flex items-center gap-1.5">
                            <FileText className="h-3 w-3 text-amber-500" />
                            <span>Diagnostic: {confidenceBreakdown.diagnostic.toFixed(1)}%</span>
                          </div>
                        )}
                        {confidenceBreakdown.prescreening > 0 && (
                          <div className="flex items-center gap-1.5">
                            <Activity className="h-3 w-3 text-cyan-500" />
                            <span>Prescreening: {confidenceBreakdown.prescreening.toFixed(1)}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            {/* Today's Forecast - Top 3 Recommendations */}
            <div className="flex items-start gap-2 p-3 rounded-xl bg-background/60 backdrop-blur-sm border border-teal-100 dark:border-teal-900/50">
              <Zap className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <div className="text-xs font-medium text-muted-foreground mb-1.5">Today's Forecast</div>
                {forecastMessage ? (
                  <p className="text-sm text-foreground leading-relaxed">{forecastMessage}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {topRecommendations.map((rec) => (
                      <li key={rec.id} className="flex items-center gap-2 text-sm text-foreground">
                        {rec.icon}
                        <span>{rec.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
