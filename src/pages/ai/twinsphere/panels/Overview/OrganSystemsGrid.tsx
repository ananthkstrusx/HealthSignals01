import { useTwinSphere } from "../../context/useTwinSphere";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Heart, Wind, Activity, Brain, Droplets, Pill, TrendingUp, TrendingDown, Minus, Database, Clock } from "lucide-react";
import { format } from "date-fns";

const formatDataSource = (source?: string) => {
  if (!source) return "Unknown";
  switch (source) {
    case 'clinical_lab_baseline': return 'EMR Baseline';
    case 'laboratory_results': return 'Lab Results';
    case 'blood_work': return 'Blood Work';
    case 'vital_signs': return 'Vitals';
    case 'vitalfusion': return 'AI Scan';
    case 'health_prescreening': return 'Prescreening';
    case 'default': return 'Default';
    default: return source.replace(/_/g, ' ');
  }
};

const formatLastUpdated = (date?: string | null) => {
  if (!date) return "N/A";
  try {
    return format(new Date(date), 'MMM d, HH:mm');
  } catch {
    return "N/A";
  }
};

const organIcons: Record<string, React.ReactNode> = {
  cardiovascular: <Heart className="h-5 w-5" />,
  respiratory: <Wind className="h-5 w-5" />,
  metabolic: <Activity className="h-5 w-5" />,
  neurological: <Brain className="h-5 w-5" />,
  renal: <Droplets className="h-5 w-5" />,
  hepatic: <Pill className="h-5 w-5" />,
};

const getScoreColor = (score: number) => {
  if (score >= 80) return "text-teal-600 dark:text-teal-400";
  if (score >= 65) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
};

const getScoreBg = (score: number) => {
  if (score >= 80) return "bg-teal-500/10 text-teal-600 dark:text-teal-400";
  if (score >= 65) return "bg-amber-500/10 text-amber-600 dark:text-amber-400";
  return "bg-rose-500/10 text-rose-600 dark:text-rose-400";
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'healthy': return { label: "Healthy", variant: "default" as const };
    case 'warning': return { label: "Monitor", variant: "secondary" as const };
    case 'critical': return { label: "Attention", variant: "destructive" as const };
    default: return { label: "Unknown", variant: "outline" as const };
  }
};

const getTrendIcon = (trend?: string) => {
  switch (trend) {
    case 'improving': return <TrendingUp className="h-3 w-3 text-green-500" />;
    case 'declining': return <TrendingDown className="h-3 w-3 text-red-500" />;
    default: return <Minus className="h-3 w-3 text-yellow-500" />;
  }
};

export function OrganSystemsGrid() {
  const { twinState } = useTwinSphere();
  const organSystems = twinState.organSystems;

  if (Object.keys(organSystems).length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">No Organ System Data</h3>
          <p className="text-sm text-muted-foreground">
            Calibrate your TwinSphere™ model to populate organ system scores.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Object.entries(organSystems).map(([key, organ]) => {
        const organData = organ as { 
          name: string; 
          score: number; 
          status: string; 
          trend?: string; 
          parameters?: Record<string, number>;
          dataSource?: string;
          lastUpdated?: string | null;
        };
        const status = getStatusBadge(organData.status);
        
        return (
          <Card key={key} className="overflow-hidden hover:shadow-md transition-all duration-200 rounded-2xl border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-shrink">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${getScoreBg(organData.score)}`}>
                    {organIcons[key] || <Activity className="h-5 w-5" />}
                  </div>
                  <CardTitle className="text-base truncate">{organData.name}</CardTitle>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {getTrendIcon(organData.trend)}
                  <Badge variant={status.variant} className="text-xs whitespace-nowrap">{status.label}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Score Display */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Health Score</span>
                  <span className={`font-bold text-lg ${getScoreColor(organData.score)}`}>
                    {organData.score.toFixed(0)}/100
                  </span>
                </div>
                <Progress value={organData.score} className="h-2" />
                
                {/* Parameters */}
                {organData.parameters && Object.keys(organData.parameters).length > 0 && (
                  <div className="space-y-1 pt-2 border-t">
                    {Object.entries(organData.parameters).slice(0, 3).map(([param, value]) => (
                      <div key={param} className="flex justify-between text-xs">
                        <span className="text-muted-foreground capitalize">
                          {param.replace(/_/g, ' ')}
                        </span>
                        <span className="font-medium">
                          {typeof value === 'number' ? value.toFixed(1) : value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Data Source & Last Updated */}
                <div className="pt-2 border-t border-dashed border-muted-foreground/20">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Database className="h-3 w-3" />
                      <span>{formatDataSource(organData.dataSource)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{formatLastUpdated(organData.lastUpdated)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
