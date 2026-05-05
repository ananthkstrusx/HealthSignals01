import { Brain } from "lucide-react";
import { TwinCard } from "../../components/ui/TwinCard";
import { ConfidenceBar } from "../../components/ui/ConfidenceBar";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useTwinBaseline } from "../../hooks/useTwinBaseline";

// Shows how mature and reliable the digital twin is
export function TwinConfidencePanel() {
  const baseline = useTwinBaseline();

  return (
    <TwinCard
      title="Twin Confidence"
      subtitle="How well your Twin knows you"
      icon={<Brain className="h-4 w-4" />}
    >
      <div className="space-y-3">
        <ConfidenceBar 
          value={baseline.baselineConfidence} 
          label="Baseline Maturity"
        />
        
        <div className="flex items-center justify-between">
          <StatusBadge 
            status={baseline.isLearning ? "Learning" : "Steady"} 
            size="sm" 
          />
          <span className="text-[10px] text-muted-foreground">
            {baseline.scanCount} scans • {baseline.daysSinceFirstScan} days
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed break-words whitespace-normal">
          {baseline.baselineConfidence < 30 && (
            <>Your Twin is just getting started. Each scan helps build a more accurate picture of your unique patterns.</>
          )}
          {baseline.baselineConfidence >= 30 && baseline.baselineConfidence < 60 && (
            <>Your Twin is still learning your patterns. Regular scans will strengthen its understanding of your baseline.</>
          )}
          {baseline.baselineConfidence >= 60 && baseline.baselineConfidence < 80 && (
            <>Your Twin is building confidence in your patterns. Insights are becoming more personalized.</>
          )}
          {baseline.baselineConfidence >= 80 && (
            <>Your Twin has established a reliable baseline. Insights are highly personalized to your unique patterns.</>
          )}
        </p>
      </div>
    </TwinCard>
  );
}
