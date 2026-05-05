import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TwinCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  compact?: boolean;
}

export function TwinCard({ title, subtitle, icon, children, className, compact }: TwinCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-gradient-to-br from-background via-background to-muted/20",
        "shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden",
        compact ? "p-3" : "p-4",
        className
      )}
    >
      <div className={cn("flex items-center gap-2", compact ? "mb-2" : "mb-3")}>
        {icon && (
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-teal-500/10 to-cyan-500/10 text-teal-600 dark:text-teal-400 flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h3 className={cn("font-semibold text-foreground truncate", compact ? "text-xs" : "text-sm")}>
            {title}
          </h3>
          {subtitle && (
            <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="min-w-0 overflow-hidden">
        {children}
      </div>
    </div>
  );
}
