import { Signal, AlertTriangle } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { ConfidenceBar } from "../../components/ui/ConfidenceBar";
import { useSignalQuality } from "../../hooks/useSignalQuality";
import { cn } from "@/lib/utils";

// Transparency panel showing signal reliability
export function SignalReliabilityPanel() {
  const quality = useSignalQuality();

  return (
    <TwinCard
      title="Signal Reliability"
      subtitle="Data quality indicators"
      icon={<Signal className="h-4 w-4" />}
    >
      <div className="space-y-3">
        {/* Overall quality indicator */}
        <div className="flex items-center justify-between">
          <span className={cn(
            "text-sm font-semibold",
            quality.isReliable ? "text-teal-600 dark:text-teal-400" : "text-amber-600 dark:text-amber-400"
          )}>
            {quality.qualityLabel}
          </span>
          <span className="text-xs text-muted-foreground">
            {quality.overall.toFixed(0)}% overall
          </span>
        </div>

        {/* Individual quality bars */}
        <div className="space-y-2">
          <ConfidenceBar value={quality.motion} label="Motion Stability" size="sm" />
          <ConfidenceBar value={quality.lighting} label="Lighting Quality" size="sm" />
          <ConfidenceBar value={quality.stability} label="Data Completeness" size="sm" />
          <ConfidenceBar value={quality.dataRecency} label="Data Recency" size="sm" />
        </div>

        {/* Issues list */}
        {quality.issues.length > 0 && (
          <div className="pt-2 border-t border-dashed border-muted/30 space-y-1">
            {quality.issues.map((issue, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3 w-3" />
                <span>{issue}</span>
              </div>
            ))}
          </div>
        )}

        {/* Suppression notice */}
        {quality.shouldSuppressInsights && (
          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <p className="text-[10px] text-amber-700 dark:text-amber-300 break-words whitespace-normal">
              Some insights are being suppressed due to low signal quality. 
              A new scan in better conditions may improve results.
            </p>
          </div>
        )}
      </div>
    </TwinCard>
  );
}
