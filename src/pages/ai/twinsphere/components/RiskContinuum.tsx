import { useTwinSphere } from "../context/useTwinSphere";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Heart, Activity, Brain, Gauge, HelpCircle } from "lucide-react";

interface RiskNode {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  score: number | null;
  band: "low" | "moderate" | "high" | "unknown";
}

const getBandColor = (band: string) => {
  switch (band) {
    case "low": return {
      bg: "bg-teal-500",
      text: "text-teal-600 dark:text-teal-400",
      badge: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800"
    };
    case "moderate": return {
      bg: "bg-amber-500",
      text: "text-amber-600 dark:text-amber-400",
      badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800"
    };
    case "high": return {
      bg: "bg-rose-500",
      text: "text-rose-600 dark:text-rose-400",
      badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800"
    };
    default: return {
      bg: "bg-muted",
      text: "text-muted-foreground",
      badge: "bg-muted text-muted-foreground border-muted"
    };
  }
};

const getRiskBand = (score: number | null): "low" | "moderate" | "high" | "unknown" => {
  if (score === null) return "unknown";
  if (score <= 35) return "low";
  if (score <= 65) return "moderate";
  return "high";
};

export function RiskContinuum() {
  const { twinState, stabilityIndex } = useTwinSphere();
  const [activeNode, setActiveNode] = useState<string | null>(null);

  // Get risk scores from organ systems - use null if not available
  const cardioScore = twinState.organSystems.cardiovascular?.score ?? null;
  const metabolicScore = twinState.organSystems.metabolic?.score ?? null;
  const neuroScore = twinState.organSystems.neurological?.score ?? null;
  
  // Convert health scores to risk scores (inverse) only if available
  const cardioRisk = cardioScore !== null ? 100 - cardioScore : null;
  const metabolicRisk = metabolicScore !== null ? 100 - metabolicScore : null;
  const autonomicRisk = neuroScore !== null ? 100 - neuroScore : null;
  const overallRisk = stabilityIndex !== null ? 100 - stabilityIndex : null;

  const riskNodes: RiskNode[] = [
    {
      id: "cardiovascular",
      label: "Cardiovascular",
      shortLabel: "CV",
      icon: <Heart className="h-4 w-4" />,
      score: cardioRisk,
      band: getRiskBand(cardioRisk),
    },
    {
      id: "metabolic",
      label: "Metabolic",
      shortLabel: "Meta",
      icon: <Activity className="h-4 w-4" />,
      score: metabolicRisk,
      band: getRiskBand(metabolicRisk),
    },
    {
      id: "autonomic",
      label: "Autonomic",
      shortLabel: "Auto",
      icon: <Brain className="h-4 w-4" />,
      score: autonomicRisk,
      band: getRiskBand(autonomicRisk),
    },
    {
      id: "overall",
      label: "Overall",
      shortLabel: "All",
      icon: <Gauge className="h-4 w-4" />,
      score: overallRisk,
      band: getRiskBand(overallRisk),
    },
  ];

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950 border border-slate-200/50 dark:border-slate-700/50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground">Risk Continuum</h3>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-teal-500/10 text-teal-600 border-teal-200 dark:border-teal-800">Low</Badge>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-800">Mod</Badge>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-800">High</Badge>
        </div>
      </div>

      {/* Horizontal continuum bar */}
      <div className="relative">
        {/* Background gradient bar */}
        <div className="h-2 rounded-full bg-gradient-to-r from-teal-500 via-amber-500 to-rose-500 opacity-20" />
        
        {/* Active track */}
        <div className="absolute inset-0 h-2 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-teal-500/40 via-amber-500/40 to-rose-500/40" />
        </div>

        {/* Risk nodes */}
        <div className="relative flex justify-between -mt-4">
          {riskNodes.map((node, index) => {
            const colors = getBandColor(node.band);
            const isActive = activeNode === node.id;
            
            return (
              <div
                key={node.id}
                className="flex flex-col items-center"
                style={{ width: `${100 / riskNodes.length}%` }}
                onMouseEnter={() => setActiveNode(node.id)}
                onMouseLeave={() => setActiveNode(null)}
                onClick={() => setActiveNode(isActive ? null : node.id)}
              >
                {/* Node dot */}
                <div
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center",
                    "border-2 border-background shadow-sm",
                    "transition-all duration-200 cursor-pointer",
                    colors.bg,
                    isActive && "scale-125 shadow-md"
                  )}
                >
                  <div className="text-white">
                    {node.score === null ? <HelpCircle className="h-4 w-4" /> : node.icon}
                  </div>
                </div>
                
                {/* Label */}
                <div className="mt-2 text-center">
                  <div className="text-xs font-medium hidden sm:block">{node.label}</div>
                  <div className="text-xs font-medium sm:hidden">{node.shortLabel}</div>
                  {node.score !== null ? (
                    <Badge 
                      variant="outline" 
                      className={cn("text-[10px] px-1.5 py-0 h-4 mt-1 capitalize", colors.badge)}
                    >
                      {node.band}
                    </Badge>
                  ) : (
                    <Badge 
                      variant="outline" 
                      className="text-[10px] px-1.5 py-0 h-4 mt-1 text-muted-foreground"
                    >
                      No data
                    </Badge>
                  )}
                </div>

                {/* Expanded detail on hover/tap */}
                {isActive && (
                  <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-10 p-3 rounded-xl bg-background border shadow-lg animate-fade-in min-w-[140px]">
                    <div className="text-xs text-muted-foreground mb-1">{node.label} Risk</div>
                    {node.score !== null ? (
                      <>
                        <div className={cn("text-lg font-bold", colors.text)}>
                          {Math.round(node.score)}%
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Band: <span className="capitalize font-medium">{node.band}</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        No data available
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
