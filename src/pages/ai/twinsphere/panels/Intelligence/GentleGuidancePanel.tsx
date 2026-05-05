import { Lightbulb } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { useTwinMemory } from "../../hooks/useTwinMemory";
import { useSignalQuality } from "../../hooks/useSignalQuality";
import { cn } from "@/lib/utils";

// Non-prescriptive, gentle guidance panel
export function GentleGuidancePanel() {
  const { guidanceItems } = useTwinMemory();
  const { shouldSuppressInsights, isReliable } = useSignalQuality();

  // Don't show guidance if signal quality is too low
  if (shouldSuppressInsights) {
    return (
      <TwinCard
        title="Gentle Guidance"
        subtitle="Personalized observations"
        icon={<Lightbulb className="h-4 w-4" />}
      >
        <p className="text-xs text-muted-foreground py-2">
          Guidance will appear when signal quality improves.
        </p>
      </TwinCard>
    );
  }

  if (guidanceItems.length === 0) {
    return (
      <TwinCard
        title="Gentle Guidance"
        subtitle="Personalized observations"
        icon={<Lightbulb className="h-4 w-4" />}
      >
        <p className="text-xs text-muted-foreground py-2">
          No specific observations at this time. Your patterns look balanced.
        </p>
      </TwinCard>
    );
  }

  const categoryIcons: Record<string, string> = {
    hydration: "💧",
    sleep: "🌙",
    activity: "🚶",
    nutrition: "🥗",
    stress: "🧘",
    general: "💡",
  };

  return (
    <TwinCard
      title="Gentle Guidance"
      subtitle="Personalized observations"
      icon={<Lightbulb className="h-4 w-4" />}
    >
      <div className="space-y-2">
        {guidanceItems.slice(0, 3).map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-2 p-2 rounded-lg bg-muted/20"
          >
            <span className="text-sm flex-shrink-0">
              {categoryIcons[item.category] || "💡"}
            </span>
            <div className="flex-1 min-w-0 overflow-hidden">
              <p className="text-xs text-foreground leading-relaxed break-words whitespace-normal">
                {item.message}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {item.source}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground mt-3 pt-2 border-t border-dashed border-muted/30 italic break-words whitespace-normal">
        These are observations from your patterns, not medical advice.
      </p>
    </TwinCard>
  );
}
