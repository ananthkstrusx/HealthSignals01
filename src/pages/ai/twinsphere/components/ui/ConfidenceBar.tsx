import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  value: number; // 0-100
  label?: string;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ConfidenceBar({ 
  value, 
  label, 
  showLabel = true, 
  size = "md",
  className 
}: ConfidenceBarProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  
  const getBarColor = () => {
    if (clampedValue >= 80) return "bg-gradient-to-r from-teal-500 to-cyan-500";
    if (clampedValue >= 60) return "bg-gradient-to-r from-cyan-500 to-blue-500";
    if (clampedValue >= 40) return "bg-gradient-to-r from-amber-500 to-orange-500";
    return "bg-gradient-to-r from-orange-500 to-red-500";
  };

  const heights = {
    sm: "h-1",
    md: "h-1.5",
    lg: "h-2",
  };

  return (
    <div className={cn("w-full", className)}>
      {showLabel && (
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-muted-foreground">{label}</span>
          <span className="text-[10px] font-medium text-foreground">{clampedValue.toFixed(0)}%</span>
        </div>
      )}
      <div className={cn("w-full bg-muted/50 rounded-full overflow-hidden", heights[size])}>
        <div
          className={cn("h-full rounded-full transition-all duration-500", getBarColor())}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
}
