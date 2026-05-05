import { User } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useTwinMemory } from "../../hooks/useTwinMemory";
import { useTwinBaseline } from "../../hooks/useTwinBaseline";

// Human-readable twin state panel
export function TwinStatusPanel() {
  const { twinStatus, statusExplanation, circadianPhase } = useTwinMemory();
  const { maturityLabel, scanCount } = useTwinBaseline();

  const timeGreeting = () => {
    switch (circadianPhase) {
      case "morning": return "Good morning";
      case "afternoon": return "Good afternoon";
      case "evening": return "Good evening";
      case "night": return "Good night";
    }
  };

  return (
    <TwinCard
      title="Your Twin Status"
      subtitle={timeGreeting()}
      icon={<User className="h-4 w-4" />}
    >
      <div className="space-y-3">
        {/* Status badge prominently displayed */}
        <div className="flex items-center justify-center py-2">
          <StatusBadge status={twinStatus} size="lg" />
        </div>

        {/* Status explanation */}
        <p className="text-xs text-center text-muted-foreground break-words whitespace-normal">
          {statusExplanation}
        </p>

        {/* Meta info */}
        <div className="flex items-center justify-between pt-2 border-t border-dashed border-muted/30">
          <span className="text-[10px] text-muted-foreground">
            Twin Maturity: {maturityLabel}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {scanCount} scans
          </span>
        </div>
      </div>
    </TwinCard>
  );
}
