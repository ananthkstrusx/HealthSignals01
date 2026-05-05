import { cn } from "@/lib/utils";

type StatusType = "Steady" | "Recovering" | "Rebalancing" | "Under Load" | "Balanced" | "Learning";

interface StatusBadgeProps {
  status: StatusType;
  size?: "sm" | "md" | "lg";
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({ status, size = "md", showDot = true, className }: StatusBadgeProps) {
  const getStatusStyles = () => {
    switch (status) {
      case "Steady":
      case "Balanced":
        return {
          bg: "bg-teal-500/10 dark:bg-teal-500/20",
          text: "text-teal-700 dark:text-teal-300",
          dot: "bg-teal-500",
        };
      case "Recovering":
        return {
          bg: "bg-cyan-500/10 dark:bg-cyan-500/20",
          text: "text-cyan-700 dark:text-cyan-300",
          dot: "bg-cyan-500",
        };
      case "Rebalancing":
        return {
          bg: "bg-amber-500/10 dark:bg-amber-500/20",
          text: "text-amber-700 dark:text-amber-300",
          dot: "bg-amber-500",
        };
      case "Under Load":
        return {
          bg: "bg-orange-500/10 dark:bg-orange-500/20",
          text: "text-orange-700 dark:text-orange-300",
          dot: "bg-orange-500",
        };
      case "Learning":
        return {
          bg: "bg-purple-500/10 dark:bg-purple-500/20",
          text: "text-purple-700 dark:text-purple-300",
          dot: "bg-purple-500 animate-pulse",
        };
      default:
        return {
          bg: "bg-muted",
          text: "text-muted-foreground",
          dot: "bg-muted-foreground",
        };
    }
  };

  const styles = getStatusStyles();

  const sizes = {
    sm: "text-[10px] px-1.5 py-0.5 gap-1",
    md: "text-xs px-2 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  };

  const dotSizes = {
    sm: "h-1.5 w-1.5",
    md: "h-2 w-2",
    lg: "h-2.5 w-2.5",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        styles.bg,
        styles.text,
        sizes[size],
        className
      )}
    >
      {showDot && (
        <span className={cn("rounded-full", styles.dot, dotSizes[size])} />
      )}
      {status}
    </div>
  );
}
