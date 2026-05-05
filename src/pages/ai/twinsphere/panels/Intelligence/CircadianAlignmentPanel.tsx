import { Clock, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { useCircadianOptional } from "@/contexts/CircadianRhythmContext";
import { useTwinMemory } from "../../hooks/useTwinMemory";
import { cn } from "@/lib/utils";

// Shows time-of-day physiological alignment using real RAI data from AcuVital One
export function CircadianAlignmentPanel() {
  // Try to get real circadian data from AcuVital One
  const circadianContext = useCircadianOptional();
  const fallbackMemory = useTwinMemory();
  
  // Use real RAI score if available, otherwise fall back to useTwinMemory calculation
  const hasRealData = circadianContext?.raiScore && circadianContext.raiScore.rai_score !== undefined;
  
  const circadianAlignment = hasRealData 
    ? circadianContext.raiScore.rai_score 
    : fallbackMemory.circadianAlignment;
    
  const chronotypeClass = hasRealData && circadianContext.raiScore?.chronotype_class
    ? circadianContext.raiScore.chronotype_class
    : null;
  
  // Determine phase from chronotype or time-based fallback
  const circadianPhase = chronotypeClass 
    ? getPhaseFromChronotype(chronotypeClass)
    : fallbackMemory.circadianPhase;

  // Get status label based on RAI score
  const getStatusLabel = (score: number): string => {
    if (score >= 75) return "Aligned";
    if (score >= 50) return "Mildly Misaligned";
    return "Disrupted";
  };

  const phaseLabels = {
    morning: "Morning",
    afternoon: "Afternoon", 
    evening: "Evening",
    night: "Night",
  };

  const phaseIcons = {
    morning: Sunrise,
    afternoon: Sun,
    evening: Sunset,
    night: Moon,
  };

  const alignmentColor = circadianAlignment >= 75 
    ? "text-teal-500" 
    : circadianAlignment >= 50 
      ? "text-amber-500" 
      : "text-orange-500";

  const statusLabel = getStatusLabel(circadianAlignment);
  const PhaseIcon = phaseIcons[circadianPhase];

  return (
    <TwinCard
      title="Circadian Alignment"
      subtitle={hasRealData ? "Powered by AcuVital RIL" : "Time-of-day harmony"}
      icon={<Clock className="h-4 w-4" />}
    >
      <div className="flex items-center gap-4">
        {/* Circular RAI gauge visualization */}
        <div className="relative h-16 w-16 flex-shrink-0">
          {/* Clock face */}
          <div className="absolute inset-0 rounded-full border-2 border-muted/30" />
          
          {/* Alignment arc */}
          <svg className="absolute inset-0 h-16 w-16 -rotate-90">
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeDasharray={`${(circadianAlignment / 100) * 176} 176`}
              className={alignmentColor}
            />
          </svg>
          
          {/* Center status label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <PhaseIcon className={cn("h-4 w-4 mb-0.5", alignmentColor)} />
            <span className={cn("text-[9px] font-medium", alignmentColor)}>
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Phase info */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-foreground">
              {phaseLabels[circadianPhase]}
            </span>
            {chronotypeClass && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-united-blue-muted text-united-gold border border-united-blue-light/30">
                {chronotypeClass}
              </span>
            )}
            <div className={cn(
              "h-1.5 w-1.5 rounded-full",
              circadianAlignment >= 75 ? "bg-teal-500" : 
              circadianAlignment >= 50 ? "bg-amber-500" : "bg-orange-500"
            )} />
          </div>
          
          <p className="text-[10px] text-muted-foreground break-words whitespace-normal">
            {circadianAlignment >= 80 && "Your rhythm signals are well-aligned with the time of day"}
            {circadianAlignment >= 60 && circadianAlignment < 80 && "Your signals show reasonable circadian alignment"}
            {circadianAlignment >= 40 && circadianAlignment < 60 && "Some signals may be misaligned with daily patterns"}
            {circadianAlignment < 40 && "Your signals suggest potential circadian disruption"}
          </p>
          
          {/* Data source indicator */}
          <div className="mt-1.5 flex items-center gap-1">
            <div className={cn(
              "h-1.5 w-1.5 rounded-full",
              hasRealData ? "bg-teal-500" : "bg-muted-foreground/40"
            )} />
            <span className="text-[9px] text-muted-foreground">
              {hasRealData 
                ? `RAI via AcuVital (${circadianContext.sessions.length} sessions)`
                : "Estimated from current vitals"
              }
            </span>
          </div>
        </div>
      </div>
    </TwinCard>
  );
}

// Helper to derive phase from chronotype
function getPhaseFromChronotype(chronotype: string): "morning" | "afternoon" | "evening" | "night" {
  const hour = new Date().getHours();
  
  // Adjust phase windows based on chronotype
  if (chronotype === 'morning') {
    if (hour >= 4 && hour < 11) return "morning";
    if (hour >= 11 && hour < 16) return "afternoon";
    if (hour >= 16 && hour < 20) return "evening";
    return "night";
  } else if (chronotype === 'evening') {
    if (hour >= 7 && hour < 13) return "morning";
    if (hour >= 13 && hour < 18) return "afternoon";
    if (hour >= 18 && hour < 23) return "evening";
    return "night";
  } else {
    // intermediate - standard windows
    if (hour >= 5 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 21) return "evening";
    return "night";
  }
}
