import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, Clock, AlertTriangle, Info, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface ForecastEnginePanelProps {
  patientId: string;
}

interface ForecastMetric {
  name: string;
  current: number;
  predicted: number;
  confidence: number;
  uncertainty: { epistemic: number; aleatoric: number };
  trend: 'up' | 'down' | 'stable';
  unit: string;
  available: boolean;
}

export function ForecastEnginePanel({ patientId }: ForecastEnginePanelProps) {
  const [selectedHorizon, setSelectedHorizon] = useState('1h');

  const horizons = [
    { value: '5m', label: '5 min' },
    { value: '1h', label: '1 hour' },
    { value: '6h', label: '6 hours' },
    { value: '24h', label: '24 hours' },
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' }
  ];

  // Fetch actual predictions from database
  const { data: forecastData, isLoading } = useQuery({
    queryKey: ["twinsphere-forecasts", patientId, selectedHorizon],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("twinsphere_predictions")
        .select("*")
        .eq("patient_id", patientId)
        .eq("prediction_horizon", selectedHorizon)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  // Parse predictions from database predicted_state or return empty array
  const currentForecasts: ForecastMetric[] = forecastData?.predicted_state 
    ? (forecastData.predicted_state as unknown as ForecastMetric[])
    : [];

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.8) return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 text-xs">{Math.round(confidence * 100)}%</Badge>;
    if (confidence >= 0.65) return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 text-xs">{Math.round(confidence * 100)}%</Badge>;
    return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-xs">{Math.round(confidence * 100)}%</Badge>;
  };

  const getTrendIcon = (trend: ForecastMetric['trend']) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-emerald-500 rotate-0" />;
      case 'down':
        return <TrendingUp className="h-4 w-4 text-amber-500 rotate-180" />;
      default:
        return <div className="h-4 w-4 flex items-center justify-center text-muted-foreground">—</div>;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Forecast Engine — Multi-Horizon Predictions"
        description="The Forecast Engine generates multi-horizon predictions (5 minutes to 30 days) using Temporal Fusion Transformer (TFT) models with uncertainty estimation. Each prediction shows mean value, confidence interval, and key driving factors."
        details="Predictions include two types of uncertainty: Epistemic (model uncertainty - can be reduced with more data) and Aleatoric (inherent data variability - cannot be reduced). Green confidence (≥80%) = reliable, Yellow (65-79%) = use with caution, Red (<65%) = high uncertainty. Longer horizons naturally have lower confidence."
        icon={<TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Horizon Selector */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Prediction Horizon
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedHorizon} onValueChange={setSelectedHorizon}>
            <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
              <TabsList className="flex w-max sm:w-full gap-1 p-1">
                {horizons.map((h) => (
                  <TabsTrigger
                    key={h.value}
                    value={h.value}
                    className="min-h-[40px] text-xs sm:text-sm px-3 sm:px-4"
                  >
                    {h.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            {horizons.map((h) => (
              <TabsContent key={h.value} value={h.value} className="mt-4">
                {isLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-32" />
                    ))}
                  </div>
                ) : currentForecasts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {currentForecasts.map((metric) => (
                      <div
                        key={metric.name}
                        className={`p-3 sm:p-4 rounded-lg border ${
                          metric.available ? 'bg-card' : 'bg-muted/30 border-dashed'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">{metric.name}</span>
                          {metric.available ? (
                            getConfidenceBadge(metric.confidence)
                          ) : (
                            <Badge variant="outline" className="text-xs">N/A</Badge>
                          )}
                        </div>

                        {metric.available ? (
                          <>
                            <div className="flex items-center gap-3 mb-3">
                              <div>
                                <div className="text-xs text-muted-foreground">Current</div>
                                <div className="text-lg font-semibold">
                                  {metric.current} <span className="text-xs text-muted-foreground">{metric.unit}</span>
                                </div>
                              </div>
                              <div className="flex-shrink-0">
                                {getTrendIcon(metric.trend)}
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground">Predicted</div>
                                <div className="text-lg font-semibold text-primary">
                                  {metric.predicted} <span className="text-xs text-muted-foreground">{metric.unit}</span>
                                </div>
                              </div>
                            </div>

                            {/* Uncertainty Breakdown */}
                            <div className="pt-2 border-t space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Epistemic</span>
                                <span>{Math.round(metric.uncertainty.epistemic * 100)}%</span>
                              </div>
                              <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Aleatoric</span>
                                <span>{Math.round(metric.uncertainty.aleatoric * 100)}%</span>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <AlertTriangle className="h-4 w-4" />
                            <span>Insufficient data for this horizon</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium mb-1">No predictions available</p>
                    <p className="text-sm">Complete more health scans to enable forecasting for this horizon</p>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Model Info */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Info className="h-3.5 w-3.5" />
              Model: TFT v1.0.0
            </div>
            <div>Predictions require sufficient historical data</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
