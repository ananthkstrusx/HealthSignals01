import { Scale } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useTwinMemory } from "../../hooks/useTwinMemory";
import { cn } from "@/lib/utils";

// Balance visualization between recovery and strain
export function RecoveryVsStrainPanel() {
  const { recoveryScore, strainScore, balanceState } = useTwinMemory();

  // Calculate bar widths for visual balance
  const total = recoveryScore + strainScore || 1;
  const recoveryWidth = (recoveryScore / total) * 100;
  const strainWidth = (strainScore / total) * 100;

  return (
    <TwinCard
      title="Recovery vs Strain"
      subtitle="Your body's current balance"
      icon={<Scale className="h-4 w-4" />}
    >
      <div className="space-y-3">
        {/* Balance indicator */}
        <div className="flex items-center justify-center">
          <StatusBadge status={balanceState} size="md" />
        </div>

        {/* Dual bar visualization */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground w-16">Recovery</span>
            <div className="flex-1 h-2 bg-muted/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, recoveryScore)}%` }}
              />
            </div>
            <span className="text-[10px] font-medium w-8 text-right">{recoveryScore.toFixed(0)}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground w-16">Strain</span>
            <div className="flex-1 h-2 bg-muted/30 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  strainScore > 70 
                    ? "bg-gradient-to-r from-orange-500 to-red-500" 
                    : "bg-gradient-to-r from-amber-500 to-orange-500"
                )}
                style={{ width: `${Math.min(100, strainScore)}%` }}
              />
            </div>
            <span className="text-[10px] font-medium w-8 text-right">{strainScore.toFixed(0)}</span>
          </div>
        </div>

        {/* Balance explanation */}
        <p className="text-[10px] text-muted-foreground text-center break-words whitespace-normal">
          {balanceState === "Balanced" && "Your recovery and demands are well-matched"}
          {balanceState === "Recovering" && "Your body appears to have capacity for recovery"}
          {balanceState === "Under Load" && "Current demands may be exceeding recovery capacity"}
          {balanceState === "Rebalancing" && "Your body is adjusting to find equilibrium"}
        </p>
      </div>
    </TwinCard>
  );
}
