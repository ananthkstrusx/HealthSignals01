import { Eye, AlertCircle } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { useTwinMemory } from "../../hooks/useTwinMemory";
import { cn } from "@/lib/utils";

// Soft monitoring panel - shows what the twin is watching without alarming
export function WhatWereWatchingPanel() {
  const { watchItems } = useTwinMemory();

  if (watchItems.length === 0) {
    return (
      <TwinCard
        title="What We're Watching"
        subtitle="Areas of attention"
        icon={<Eye className="h-4 w-4" />}
      >
        <div className="py-3 text-center">
          <p className="text-xs text-muted-foreground">
            No specific areas need attention right now.
          </p>
          <p className="text-[10px] text-muted-foreground mt-1">
            Your patterns are within expected ranges.
          </p>
        </div>
      </TwinCard>
    );
  }

  return (
    <TwinCard
      title="What We're Watching"
      subtitle="Areas of attention"
      icon={<Eye className="h-4 w-4" />}
    >
      <div className="space-y-2">
        {watchItems.map((item) => (
          <div
            key={item.id}
            className={cn(
              "flex items-start gap-2 p-2 rounded-lg",
              item.priority === "high" 
                ? "bg-orange-500/5 border border-orange-500/20" 
                : "bg-muted/30"
            )}
          >
            <AlertCircle 
              className={cn(
                "h-3.5 w-3.5 mt-0.5 flex-shrink-0",
                item.priority === "high" ? "text-orange-500" : "text-amber-500"
              )} 
            />
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-xs font-medium text-foreground truncate">{item.metric}</p>
              <p className="text-[10px] text-muted-foreground break-words whitespace-normal">{item.reason}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground mt-3 pt-2 border-t border-dashed border-muted/30 break-words whitespace-normal">
        These are soft observations, not alerts. Your Twin tracks these patterns over time.
      </p>
    </TwinCard>
  );
}
