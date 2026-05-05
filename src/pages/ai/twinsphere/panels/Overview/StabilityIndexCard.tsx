import { useTwinSphere } from "../../context/useTwinSphere";
import { useTwinBaseline } from "../../hooks/useTwinBaseline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Shield, Clock, Activity, Database, FileQuestion, FlaskConical, FileText, Cpu, Stethoscope } from "lucide-react";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const getScoreColor = (score: number | null) => {
  if (score === null) return "text-muted-foreground";
  if (score >= 80) return "text-teal-600 dark:text-teal-400";
  if (score >= 65) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
};

const getStatusBadge = (score: number | null) => {
  if (score === null) return { label: "Awaiting Data", variant: "outline" as const };
  if (score >= 80) return { label: "Excellent", variant: "default" as const };
  if (score >= 65) return { label: "Monitor", variant: "secondary" as const };
  return { label: "Attention", variant: "destructive" as const };
};

export function StabilityIndexCard() {
  const { twinState, stabilityIndex, hasRealOrganData } = useTwinSphere();
  const baseline = useTwinBaseline();
  
  // Use aggregated confidence from all data sources
  const modelConfidence = baseline.baselineConfidence / 100; // Convert to 0-1 for display
  
  const status = getStatusBadge(stabilityIndex);

  // Confidence breakdown for tooltip
  const confidenceBreakdown = {
    clinical: baseline.clinicalContribution,
    diagnostic: baseline.diagnosticContribution,
    prescreening: baseline.prescreeningContribution,
    scans: baseline.scanBasedConfidence,
    emrBaseline: baseline.emrBaselineConfidence,
  };

  return (
    <Card className="rounded-2xl border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-5 w-5 text-primary" />
            TwinSphere™ Model Status
          </CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant={modelConfidence > 0.5 ? "default" : "secondary"} className="cursor-help">
                  {baseline.baselineConfidence > 0 ? `${Math.round(baseline.baselineConfidence)}% Confidence` : "AI Est. --%"}
                </Badge>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs">
                <div className="space-y-2 text-xs">
                  <p className="font-medium">Twin Confidence Sources</p>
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
                  <p className="text-muted-foreground pt-1">
                    Maturity: {baseline.maturityLabel}
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>
      <CardContent>
        {!hasRealOrganData ? (
          <div className="text-center py-6 space-y-3">
            <FileQuestion className="h-12 w-12 mx-auto text-muted-foreground/50" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Awaiting Health Data</p>
              <p className="text-xs text-muted-foreground/70">
                Complete an AcuVital One scan to calibrate your digital twin model
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Stability Index */}
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className={`text-3xl font-bold ${getScoreColor(stabilityIndex)}`}>
                  {stabilityIndex !== null ? stabilityIndex.toFixed(0) : "--"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Stability Index</div>
                <Badge variant={status.variant} className="mt-2 text-xs">{status.label}</Badge>
              </div>

              {/* Organ Systems */}
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="text-3xl font-bold text-primary">
                  {Object.keys(twinState.organSystems).length || baseline.totalObservations}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Data Points</div>
                <div className="flex items-center justify-center gap-1 mt-2">
                  <Activity className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Active</span>
                </div>
              </div>

              {/* Data Source */}
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="flex items-center justify-center">
                  <Database className="h-7 w-7 text-primary" />
                </div>
                <div className="text-sm font-medium mt-1">AcuVital One</div>
                <div className="text-xs text-muted-foreground">Data Source</div>
              </div>

              {/* Last Calibrated */}
              <div className="text-center p-3 rounded-lg bg-muted/50">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-sm font-medium mt-1">
                  {twinState.lastCalibrated 
                    ? format(new Date(twinState.lastCalibrated), 'MMM d, HH:mm')
                    : '--'}
                </div>
                <div className="text-xs text-muted-foreground">Last Calibrated</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Overall Health Score</span>
                <span className={`font-semibold ${getScoreColor(stabilityIndex)}`}>
                  {stabilityIndex !== null ? `${stabilityIndex.toFixed(0)}/100` : "--/100"}
                </span>
              </div>
              <Progress value={stabilityIndex ?? 0} className="h-2" />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
