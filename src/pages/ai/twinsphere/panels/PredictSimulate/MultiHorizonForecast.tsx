import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Clock, AlertTriangle, Lightbulb, Activity, ChevronRight, ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useMultiHorizonForecast } from "@/hooks/useMultiHorizonForecast";
import { useForecastValidation, isInsightValidated, useCanValidateForecast } from "@/hooks/useForecastValidation";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { PhysicianValidationPanel } from "./PhysicianValidationPanel";

// United Airlines colors
const UA_NAVY = "hsl(210, 100%, 13%)";
const UA_GOLD = "hsl(45, 50%, 52%)";

interface MultiHorizonForecastProps {
  patientId: string;
}

const getRiskColor = (level: string) => {
  switch (level) {
    case 'critical': return 'bg-red-100 text-red-700 border-red-300';
    case 'high': return 'bg-orange-100 text-orange-700 border-orange-300';
    case 'medium': return 'bg-amber-100 text-amber-700 border-amber-300';
    default: return 'bg-emerald-100 text-emerald-700 border-emerald-300';
  }
};

const getConfidenceColor = (confidence: number) => {
  if (confidence >= 0.85) return 'text-green-600';
  if (confidence >= 0.70) return 'text-amber-600';
  return 'text-orange-600';
};

function ForecastSkeleton() {
  return (
    <Card className="border-2" style={{ borderColor: UA_NAVY }}>
      <CardHeader className="pb-3">
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 gap-2 mb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-24 rounded-xl" />
      </CardContent>
    </Card>
  );
}

function InsufficientDataCard() {
  return (
    <Card className="border-2" style={{ borderColor: UA_NAVY }}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg" style={{ backgroundColor: UA_NAVY }}>
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          <span style={{ color: UA_NAVY }}>Multi-Horizon Risk Forecast</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8 space-y-3">
          <Activity className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <div>
            <p className="font-medium text-foreground">Insufficient Scan Data</p>
            <p className="text-sm text-muted-foreground mt-1">
              Complete at least 3 AcuVital One scans to enable predictive forecasting
            </p>
          </div>
          <div className="flex justify-center gap-2 mt-4">
            <Badge variant="outline" className="text-xs">
              Based on Diagnoses + Vitals + Labs
            </Badge>
            <Badge variant="outline" className="text-xs">
              AI-powered insights
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Suppression notice shown when insights are awaiting physician validation
 */
function AwaitingValidationNotice() {
  return (
    <div className="mt-4 p-4 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50">
      <div className="flex items-center gap-2 text-amber-700">
        <ShieldAlert className="h-5 w-5" />
        <span className="font-medium text-sm">Awaiting Physician Validation</span>
      </div>
      <p className="text-xs text-amber-600 mt-1">
        Watch Points and Key Drivers are suppressed until validated by a physician. 
        This ensures clinical accuracy and regulatory compliance.
      </p>
    </div>
  );
}

/**
 * Validated badge shown when insights have been reviewed
 */
function ValidatedBadge() {
  return (
    <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-300 gap-1">
      <ShieldCheck className="h-3 w-3" />
      Physician Validated
    </Badge>
  );
}

export function MultiHorizonForecast({ patientId }: MultiHorizonForecastProps) {
  const { data: forecast, isLoading, error } = useMultiHorizonForecast(patientId);
  const { data: validations, isLoading: validationsLoading } = useForecastValidation(
    patientId, 
    forecast?.generatedAt
  );
  const canValidate = useCanValidateForecast();
  const [selectedHorizon, setSelectedHorizon] = useState<number | null>(null);
  const [showValidationPanel, setShowValidationPanel] = useState(false);

  if (isLoading) {
    return <ForecastSkeleton />;
  }

  if (error) {
    console.error('Forecast error:', error);
    return <InsufficientDataCard />;
  }

  if (!forecast || !forecast.horizons?.length) {
    return <InsufficientDataCard />;
  }

  const formattedTime = forecast.generatedAt 
    ? formatDistanceToNow(new Date(forecast.generatedAt), { addSuffix: true })
    : 'recently';

  const selectedForecastData = selectedHorizon !== null 
    ? forecast.horizons.find(h => h.hours === selectedHorizon) 
    : null;

  // Check if insights are validated
  const insightsValidated = isInsightValidated(validations);

  return (
    <Card className="border-2" style={{ borderColor: UA_NAVY }}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg" style={{ backgroundColor: UA_NAVY }}>
              <TrendingUp className="h-4 w-4 text-white" />
            </div>
            <span style={{ color: UA_NAVY }}>Multi-Horizon Risk Forecast</span>
          </CardTitle>
          {insightsValidated && <ValidatedBadge />}
        </div>
        <p className="text-xs text-muted-foreground">
          AI-generated from {forecast.dataPoints} scans • Updated {formattedTime}
          {forecast.stabilityIndex && (
            <span className="ml-2">• Stability: {forecast.stabilityIndex}/100</span>
          )}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Horizon Tiles */}
        <div className="grid grid-cols-5 gap-2">
          {forecast.horizons.map((horizon) => {
            const isSelected = selectedHorizon === horizon.hours;
            
            return (
              <button
                key={horizon.hours}
                onClick={() => setSelectedHorizon(isSelected ? null : horizon.hours)}
                className={cn(
                  "relative flex flex-col items-center p-3 rounded-xl border-2 transition-all duration-200",
                  "hover:scale-[1.02] hover:shadow-md",
                  isSelected ? "text-white shadow-lg" : "bg-white"
                )}
                style={{
                  backgroundColor: isSelected ? UA_NAVY : undefined,
                  borderColor: isSelected ? UA_GOLD : UA_NAVY,
                }}
              >
                {isSelected && (
                  <div 
                    className="absolute inset-x-0 bottom-0 h-1 rounded-b-lg"
                    style={{ backgroundColor: UA_GOLD }}
                  />
                )}
                <Clock className={cn("h-4 w-4 mb-1", isSelected ? "text-white" : "text-[hsl(210,100%,13%)]")} />
                <span className={cn("font-bold text-sm", isSelected ? "text-white" : "text-[hsl(210,100%,13%)]")}>
                  {horizon.label}
                </span>
                <Badge 
                  className={cn(
                    "mt-1.5 text-[10px] px-1.5 py-0",
                    isSelected ? "bg-white/20 text-white border-white/30" : getRiskColor(horizon.riskLevel)
                  )}
                  variant="outline"
                >
                  {horizon.riskLevel}
                </Badge>
              </button>
            );
          })}
        </div>

        {/* Prompt when nothing selected - SUPPRESSED: No detailed predictions shown */}
        {!selectedForecastData && (
          <div 
            className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-xl"
            style={{ borderColor: UA_NAVY }}
          >
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Select a time horizon to view risk level summary</p>
            <p className="text-xs text-muted-foreground mt-1">
              Detailed predictions require physician validation
            </p>
          </div>
        )}

        {/* Selected Horizon - SUPPRESSED: Only show risk level, not detailed predictions */}
        {selectedForecastData && (
          <div 
            className="p-4 rounded-xl border-2 bg-gradient-to-br from-slate-50 to-white animate-in slide-in-from-top-2 duration-200"
            style={{ borderColor: UA_GOLD }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5" style={{ color: UA_NAVY }} />
                <h4 className="font-semibold" style={{ color: UA_NAVY }}>
                  {selectedForecastData.label} Forecast
                </h4>
                <Badge className={getRiskColor(selectedForecastData.riskLevel)} variant="outline">
                  {selectedForecastData.riskLevel.toUpperCase()} RISK
                </Badge>
              </div>
              <span className={cn("text-sm font-medium", getConfidenceColor(selectedForecastData.confidence))}>
                {Math.round(selectedForecastData.confidence * 100)}% confidence
              </span>
            </div>

            {/* SUPPRESSED: Detailed prediction text hidden until validated */}
            <p className="text-xs text-muted-foreground mt-2 italic">
              Detailed prediction insights available after physician validation
            </p>
          </div>
        )}

        {/* SUPPRESSED: Watch Points and Key Drivers hidden until physician validation */}
        {validationsLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground ml-2">Checking validation status...</span>
          </div>
        ) : !insightsValidated ? (
          <AwaitingValidationNotice />
        ) : (
          <>
            {/* Only show validated Watch Points */}
            {forecast.watchPoints && forecast.watchPoints.length > 0 && (
              <div className="pt-2 border-t">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 mb-2">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Watch Points
                  <ValidatedBadge />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {forecast.watchPoints.slice(0, 3).map((point, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs bg-amber-50">
                      {point}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Only show validated Key Drivers */}
            {forecast.keyDrivers && forecast.keyDrivers.length > 0 && (
              <div className="pt-2 border-t">
                <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600 mb-2">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Key Drivers
                  <ValidatedBadge />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {forecast.keyDrivers.slice(0, 3).map((driver, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs bg-blue-50">
                      {driver}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Physician Validation Panel - only shown to providers */}
        {canValidate && !insightsValidated && forecast && (
          <PhysicianValidationPanel
            patientId={patientId}
            forecast={forecast}
            isOpen={showValidationPanel}
            onToggle={() => setShowValidationPanel(!showValidationPanel)}
          />
        )}
      </CardContent>
    </Card>
  );
}
