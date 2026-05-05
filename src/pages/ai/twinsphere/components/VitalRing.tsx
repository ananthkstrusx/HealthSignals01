import { useState } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp } from "lucide-react";

interface VitalRingProps {
  label: string;
  value: number | null;
  unit: string;
  min: number;
  max: number;
  optimalMin?: number;
  optimalMax?: number;
  icon: React.ReactNode;
  dataSource?: string;
  trend?: "up" | "down" | "stable";
  secondaryValue?: number | null;
  secondaryLabel?: string;
}

const getDeviationColor = (value: number, min: number, max: number, optimalMin?: number, optimalMax?: number) => {
  if (value === null) return "stroke-muted";
  
  const lowThreshold = optimalMin ?? min + (max - min) * 0.3;
  const highThreshold = optimalMax ?? max - (max - min) * 0.3;
  
  if (value >= lowThreshold && value <= highThreshold) {
    return "stroke-teal-500";
  } else if (value < lowThreshold - (lowThreshold - min) * 0.5 || value > highThreshold + (max - highThreshold) * 0.5) {
    return "stroke-rose-500";
  }
  return "stroke-amber-500";
};

const getTextColor = (value: number | null, min: number, max: number, optimalMin?: number, optimalMax?: number) => {
  if (value === null) return "text-muted-foreground";
  
  const lowThreshold = optimalMin ?? min + (max - min) * 0.3;
  const highThreshold = optimalMax ?? max - (max - min) * 0.3;
  
  if (value >= lowThreshold && value <= highThreshold) {
    return "text-teal-600 dark:text-teal-400";
  } else if (value < lowThreshold - (lowThreshold - min) * 0.5 || value > highThreshold + (max - highThreshold) * 0.5) {
    return "text-rose-600 dark:text-rose-400";
  }
  return "text-amber-600 dark:text-amber-400";
};

export function VitalRing({
  label,
  value,
  unit,
  min,
  max,
  optimalMin,
  optimalMax,
  icon,
  dataSource,
  trend,
  secondaryValue,
  secondaryLabel,
}: VitalRingProps) {
  const [expanded, setExpanded] = useState(false);
  
  const size = 100;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * Math.PI; // Semi-circle
  
  const normalizedValue = value !== null 
    ? Math.min(Math.max((value - min) / (max - min), 0), 1)
    : 0;
  const offset = circumference - normalizedValue * circumference;

  const strokeColor = getDeviationColor(value ?? 0, min, max, optimalMin, optimalMax);
  const textColor = getTextColor(value, min, max, optimalMin, optimalMax);

  return (
    <div
      className={cn(
        "group relative p-4 rounded-2xl bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950",
        "border border-slate-200/50 dark:border-slate-700/50",
        "hover:shadow-md hover:border-teal-200 dark:hover:border-teal-800",
        "transition-all duration-200 cursor-pointer"
      )}
      onClick={() => setExpanded(!expanded)}
    >
      {/* Icon and Label */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
            {icon}
          </div>
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
        </div>
        {trend && (
          <div className={cn(
            "p-1 rounded-full",
            trend === "up" ? "bg-emerald-500/10 text-emerald-500" :
            trend === "down" ? "bg-rose-500/10 text-rose-500" :
            "bg-amber-500/10 text-amber-500"
          )}>
            {trend === "up" ? <ChevronUp className="h-3 w-3" /> :
             trend === "down" ? <ChevronDown className="h-3 w-3" /> :
             <span className="block h-3 w-3 flex items-center justify-center">—</span>}
          </div>
        )}
      </div>

      {/* Semi-circular ring */}
      <div className="flex flex-col items-center">
        <div className="relative" style={{ width: size, height: size / 2 + 10 }}>
          <svg 
            width={size} 
            height={size / 2 + 10} 
            className="overflow-visible"
          >
            {/* Background arc */}
            <path
              d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              className="text-muted/20"
            />
            {/* Progress arc */}
            <path
              d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
              fill="none"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              className={cn("transition-all duration-500", strokeColor)}
              style={{
                strokeDasharray: circumference,
                strokeDashoffset: offset,
              }}
            />
          </svg>
          
          {/* Center value */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <span className={cn("text-2xl font-bold", textColor)}>
              {value !== null ? Math.round(value) : "--"}
            </span>
            <span className="text-xs text-muted-foreground">{unit}</span>
          </div>
        </div>

        {/* Secondary value (for BP) */}
        {secondaryValue !== null && secondaryLabel && (
          <div className="text-center mt-1">
            <span className="text-xs text-muted-foreground">{secondaryLabel}: </span>
            <span className={cn("text-sm font-semibold", textColor)}>
              {Math.round(secondaryValue)}
            </span>
          </div>
        )}
      </div>

      {/* Data source badge */}
      {dataSource && (
        <div className="mt-2 flex justify-center">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-background/50">
            {dataSource}
          </Badge>
        </div>
      )}

      {/* Expanded details */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-dashed border-muted/30 animate-fade-in">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Range</span>
            <span className="font-medium">{min} - {max} {unit}</span>
          </div>
          {optimalMin !== undefined && optimalMax !== undefined && (
            <div className="flex justify-between text-xs mt-1">
              <span className="text-muted-foreground">Optimal</span>
              <span className="font-medium text-teal-600 dark:text-teal-400">
                {optimalMin} - {optimalMax} {unit}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
