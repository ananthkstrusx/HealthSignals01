import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Heart, Wind, Activity, Brain, Droplets, Pill, Clock, Shield } from "lucide-react";
import { TwinSphereModel, OrganSystem } from "../hooks/useTwinSphereModel";
import { format } from "date-fns";

interface TwinSphereOverviewProps {
  model: TwinSphereModel;
  patientId: string;
}

const organIcons: Record<string, React.ReactNode> = {
  cardiovascular: <Heart className="h-5 w-5" />,
  respiratory: <Wind className="h-5 w-5" />,
  metabolic: <Activity className="h-5 w-5" />,
  neurological: <Brain className="h-5 w-5" />,
  renal: <Droplets className="h-5 w-5" />,
  hepatic: <Pill className="h-5 w-5" />,
};

const getScoreColor = (score: number) => {
  if (score >= 80) return "text-green-500";
  if (score >= 65) return "text-yellow-500";
  return "text-red-500";
};

const getScoreBg = (score: number) => {
  if (score >= 80) return "bg-green-500";
  if (score >= 65) return "bg-yellow-500";
  return "bg-red-500";
};

const getStatusBadge = (score: number) => {
  if (score >= 80) return { label: "Healthy", variant: "default" as const };
  if (score >= 65) return { label: "Monitor", variant: "secondary" as const };
  return { label: "Attention", variant: "destructive" as const };
};

export function TwinSphereOverview({ model, patientId }: TwinSphereOverviewProps) {
  const organSystems = model.organ_systems as Record<string, OrganSystem>;
  const avgScore = Object.values(organSystems)
    .map(o => o.score)
    .reduce((a, b) => a + b, 0) / Object.keys(organSystems).length;

  return (
    <div className="space-y-6">
      {/* Introduction Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <div className="p-2 rounded-lg bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            What is Forecura TwinSphere™?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Forecura TwinSphere™</strong> is your personalized Digital Twin — 
            a sophisticated AI-powered virtual model that mirrors your unique physiological state in real-time. 
            By continuously learning from your health data, including vitals, biomarkers, and lifestyle factors, 
            TwinSphere creates a dynamic representation of your body&apos;s interconnected systems.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-3 rounded-lg bg-background/60 border">
              <h4 className="font-semibold text-sm mb-1 text-primary">Predictive Insights</h4>
              <p className="text-xs text-muted-foreground">
                Anticipate health changes before they occur using advanced causal modeling and simulation
              </p>
            </div>
            <div className="p-3 rounded-lg bg-background/60 border">
              <h4 className="font-semibold text-sm mb-1 text-primary">Personalized Medicine</h4>
              <p className="text-xs text-muted-foreground">
                Simulate treatment outcomes specific to your physiology for informed decision-making
              </p>
            </div>
            <div className="p-3 rounded-lg bg-background/60 border">
              <h4 className="font-semibold text-sm mb-1 text-primary">Proactive Care</h4>
              <p className="text-xs text-muted-foreground">
                Identify risks early and receive AI-generated recommendations tailored to your health profile
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Model Status Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                TwinSphere™ Model Status
              </CardTitle>
              <CardDescription>
                Personalized physiological model v{model.model_version}
              </CardDescription>
            </div>
            <Badge variant={model.model_confidence > 0.7 ? "default" : "secondary"}>
              {(model.model_confidence * 100).toFixed(0)}% Confidence
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <div className={`text-3xl font-bold ${getScoreColor(avgScore)}`}>
                {avgScore.toFixed(0)}
              </div>
              <div className="text-xs text-muted-foreground">Stability Index</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold text-primary">
                {Object.keys(organSystems).length}
              </div>
              <div className="text-xs text-muted-foreground">Organ Systems</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <div className="text-3xl font-bold">
                {model.calibration_source === 'vitalfusion' ? 'VF' : 'Manual'}
              </div>
              <div className="text-xs text-muted-foreground">Data Source</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <div className="flex items-center justify-center gap-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {model.last_calibrated_at 
                    ? format(new Date(model.last_calibrated_at), 'MMM d, HH:mm')
                    : 'Never'}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">Last Calibrated</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Organ Systems Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(organSystems).map(([key, organ]) => {
          const status = getStatusBadge(organ.score);
          return (
            <Card key={key} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded-lg ${getScoreBg(organ.score)} bg-opacity-20`}>
                      {organIcons[key] || <Activity className="h-5 w-5" />}
                    </div>
                    <CardTitle className="text-base">{organ.name}</CardTitle>
                  </div>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Health Score</span>
                    <span className={`font-bold ${getScoreColor(organ.score)}`}>
                      {organ.score.toFixed(0)}/100
                    </span>
                  </div>
                  <Progress value={organ.score} className="h-2" />
                  
                  <div className="space-y-1 pt-2 border-t">
                    {Object.entries(organ.parameters).slice(0, 3).map(([param, value]) => (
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
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {avgScore >= 80 && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                <div className="p-1 rounded-full bg-green-500/20">
                  <Shield className="h-4 w-4 text-green-500" />
                </div>
                <div>
                  <div className="font-medium text-green-700 dark:text-green-400">
                    Excellent Health Status
                  </div>
                  <div className="text-sm text-muted-foreground">
                    All organ systems are functioning within optimal parameters.
                  </div>
                </div>
              </div>
            )}
            {avgScore < 80 && avgScore >= 65 && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <div className="p-1 rounded-full bg-yellow-500/20">
                  <Activity className="h-4 w-4 text-yellow-500" />
                </div>
                <div>
                  <div className="font-medium text-yellow-700 dark:text-yellow-400">
                    Monitoring Recommended
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Some parameters require attention. Regular monitoring advised.
                  </div>
                </div>
              </div>
            )}
            {avgScore < 65 && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <div className="p-1 rounded-full bg-red-500/20">
                  <Heart className="h-4 w-4 text-red-500" />
                </div>
                <div>
                  <div className="font-medium text-red-700 dark:text-red-400">
                    Attention Required
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Multiple systems need attention. Please consult your healthcare provider.
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
