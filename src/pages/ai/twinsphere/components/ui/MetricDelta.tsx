import { ArrowUp, ArrowDown, Minus, FlaskConical, FileText, Activity, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import { DataSource } from "../../hooks/useLongitudinalData";

interface MetricDeltaProps {
  label: string;
  value: number | null;
  previousValue?: number | null;
  unit?: string;
  direction?: "up" | "down" | "stable";
  significance?: "slight" | "moderate" | "significant" | "stable";
  showArrow?: boolean;
  baselineSource?: DataSource | null;
  className?: string;
}

// Source badge configuration
const sourceConfig: Record<DataSource, { label: string; icon: typeof FlaskConical; colorClass: string }> = {
  LAB_BASELINE: { label: "Lab", icon: FlaskConical, colorClass: "text-emerald-500" },
  LAB_RESULTS: { label: "Lab", icon: FlaskConical, colorClass: "text-emerald-500" },
  BLOOD_WORK: { label: "Lab", icon: FlaskConical, colorClass: "text-emerald-500" },
  EMR_VITALS: { label: "EMR", icon: FileText, colorClass: "text-blue-500" },
  AI_SCAN: { label: "AI", icon: Cpu, colorClass: "text-violet-500" },
};

export function MetricDelta({
  label,
  value,
  previousValue,
  unit = "",
  direction = "stable",
  significance = "stable",
  showArrow = true,
  baselineSource,
  className,
}: MetricDeltaProps) {
  const delta = value !== null && previousValue !== null ? value - previousValue : null;
  
  const getDirectionColor = () => {
    if (direction === "stable" || significance === "stable") return "text-muted-foreground";
    if (significance === "slight") return direction === "up" ? "text-amber-500" : "text-blue-500";
    if (significance === "moderate") return direction === "up" ? "text-orange-500" : "text-cyan-500";
    return direction === "up" ? "text-red-500" : "text-teal-500";
  };

  const getSignificanceLabel = () => {
    if (significance === "stable") return "Stable";
    if (significance === "slight") return direction === "up" ? "Slightly higher" : "Slightly lower";
    if (significance === "moderate") return direction === "up" ? "Trending up" : "Trending down";
    return direction === "up" ? "Notably higher" : "Notably lower";
  };

  const DirectionIcon = direction === "up" ? ArrowUp : direction === "down" ? ArrowDown : Minus;
  
  // Get source badge info
  const sourceInfo = baselineSource ? sourceConfig[baselineSource] : null;
  const SourceIcon = sourceInfo?.icon;

  return (
    <div className={cn("flex items-center justify-between py-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        {sourceInfo && SourceIcon && (
          <div className={cn("flex items-center gap-0.5", sourceInfo.colorClass)} title={`Baseline from ${sourceInfo.label}`}>
            <SourceIcon className="h-2.5 w-2.5" />
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {value !== null ? (
          <>
            <span className="text-xs font-medium text-foreground">
              {value.toFixed(1)}{unit}
            </span>
            {showArrow && (
              <div className={cn("flex items-center gap-0.5", getDirectionColor())}>
                <DirectionIcon className="h-3 w-3" />
                <span className="text-[10px]">{getSignificanceLabel()}</span>
              </div>
            )}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">--</span>
        )}
      </div>
    </div>
  );
}
