import { useEffect, useState } from "react";
import { TrendingUp, FlaskConical, FileText, Cpu, Stethoscope, Pill } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { MetricDelta } from "../../components/ui/MetricDelta";
import { useTwinTrends } from "../../hooks/useTwinTrends";
import { Badge } from "@/components/ui/badge";

// Health Data Management events for real-time updates
const HEALTH_DATA_EVENTS = {
  CLINICAL_UPDATED: 'forecura:clinical-data-updated',
  DIAGNOSTIC_UPDATED: 'forecura:diagnostic-data-updated',
  PRESCREENING_UPDATED: 'forecura:prescreening-updated',
  MEDICATION_UPDATED: 'forecura:medication-updated',
  SCAN_COMPLETE: 'acuvital:v1:scan-complete',
};

// Explains what changed since the last scan in human-friendly terms
export function ChangeSinceLastScanPanel() {
  const trends = useTwinTrends();
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  // Listen for health data updates
  useEffect(() => {
    const handleDataUpdate = () => {
      setLastUpdate(new Date());
    };

    Object.values(HEALTH_DATA_EVENTS).forEach(eventType => {
      window.addEventListener(eventType, handleDataUpdate);
    });

    return () => {
      Object.values(HEALTH_DATA_EVENTS).forEach(eventType => {
        window.removeEventListener(eventType, handleDataUpdate);
      });
    };
  }, []);

  const { sourceCounts } = trends;
  const totalSources = sourceCounts.aiScans + sourceCounts.emrVitals + sourceCounts.labResults;

  if (!trends.trendsAvailable) {
    return (
      <TwinCard
        title="Changes Since Last Scan"
        subtitle="Comparing your recent readings"
        icon={<TrendingUp className="h-4 w-4" />}
      >
        <p className="text-xs text-muted-foreground py-2">
          More scans needed to show changes over time.
        </p>
      </TwinCard>
    );
  }

  const significantChanges = [
    trends.heartRate,
    trends.spo2,
    trends.bloodPressure,
    trends.hemoglobin,
    trends.hrv,
    trends.glucose,
    trends.hba1c,
    trends.cholesterol,
  ].filter(t => t.significance !== "stable" && t.currentValue !== null);

  // Get source badge based on baseline source
  const getSourceBadge = (source?: string) => {
    switch (source) {
      case 'LAB_BASELINE':
        return (
          <Badge variant="outline" className="text-[9px] gap-0.5 py-0 px-1">
            <FlaskConical className="h-2.5 w-2.5 text-emerald-500" />
            vs Lab
          </Badge>
        );
      case 'AI_SCAN':
        return (
          <Badge variant="outline" className="text-[9px] gap-0.5 py-0 px-1">
            <Cpu className="h-2.5 w-2.5 text-violet-500" />
            vs Scan
          </Badge>
        );
      case 'EMR':
        return (
          <Badge variant="outline" className="text-[9px] gap-0.5 py-0 px-1">
            <FileText className="h-2.5 w-2.5 text-blue-500" />
            vs EMR
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <TwinCard
      title="Changes Since Last Scan"
      subtitle="Comparing your recent readings"
      icon={<TrendingUp className="h-4 w-4" />}
    >
      {/* Source summary */}
      {totalSources > 0 && (
        <div className="flex items-center gap-3 mb-2 pb-2 border-b border-dashed border-muted/30">
          {sourceCounts.labResults > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-emerald-500">
              <FlaskConical className="h-3 w-3" />
              <span>{sourceCounts.labResults + sourceCounts.labBaselines} lab</span>
            </div>
          )}
          {sourceCounts.emrVitals > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-blue-500">
              <FileText className="h-3 w-3" />
              <span>{sourceCounts.emrVitals} EMR</span>
            </div>
          )}
          {sourceCounts.aiScans > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-violet-500">
              <Cpu className="h-3 w-3" />
              <span>{sourceCounts.aiScans} scans</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1">
        {significantChanges.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            Your readings are stable since your last scan.
          </p>
        ) : (
          significantChanges.slice(0, 5).map((trend) => (
            <div key={trend.metric} className="flex items-center gap-1">
              <div className="flex-1">
                <MetricDelta
                  label={trend.metric}
                  value={trend.currentValue}
                  previousValue={trend.previousValue}
                  direction={trend.direction}
                  significance={trend.significance}
                  baselineSource={trend.baselineSource}
                />
              </div>
              {getSourceBadge(trend.baselineSource)}
            </div>
          ))
        )}
      </div>

      {significantChanges.length > 0 && (
        <p className="text-[10px] text-muted-foreground mt-2 pt-2 border-t border-dashed border-muted/30 break-words whitespace-normal">
          Overall trend: {trends.overallTrend === "improving" ? "Moving in a positive direction" : 
            trends.overallTrend === "declining" ? "Some metrics need attention" : "Maintaining stability"}
        </p>
      )}
    </TwinCard>
  );
}
