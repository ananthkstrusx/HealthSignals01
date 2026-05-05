import { useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Info, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, Minus, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ExpandedInsightContent, ExpandedMetric, ExpandedFactor } from "../utils/organInsightContent";

interface InsightBlockProps {
  headline: string;
  interpretation: string;
  confidence?: number;
  disclaimer?: string;
  priority?: "low" | "medium" | "high";
  dataSource?: string;
  className?: string;
  expandedContent?: ExpandedInsightContent;
}

const getPriorityConfig = (priority: string) => {
  switch (priority) {
    case "high":
      return {
        icon: <AlertTriangle className="h-4 w-4" />,
        bg: "bg-rose-500/10",
        text: "text-rose-600 dark:text-rose-400",
        border: "border-rose-200 dark:border-rose-800",
      };
    case "medium":
      return {
        icon: <Info className="h-4 w-4" />,
        bg: "bg-amber-500/10",
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-200 dark:border-amber-800",
      };
    default:
      return {
        icon: <CheckCircle className="h-4 w-4" />,
        bg: "bg-teal-500/10",
        text: "text-teal-600 dark:text-teal-400",
        border: "border-teal-200 dark:border-teal-800",
      };
  }
};

const TrendIcon = ({ trend }: { trend?: 'up' | 'down' | 'stable' }) => {
  if (trend === 'up') return <TrendingUp className="h-3 w-3 text-teal-500" />;
  if (trend === 'down') return <TrendingDown className="h-3 w-3 text-rose-500" />;
  return <Minus className="h-3 w-3 text-muted-foreground" />;
};

const MetricRow = ({ metric }: { metric: ExpandedMetric }) => (
  <div className="flex items-center justify-between py-1.5 border-b border-dashed border-muted/20 last:border-0">
    <span className="text-xs text-muted-foreground">{metric.label}</span>
    <div className="flex items-center gap-1.5">
      <span className="text-xs font-medium text-foreground">
        {metric.value}{metric.unit}
      </span>
      <TrendIcon trend={metric.trend} />
    </div>
  </div>
);

const FactorRow = ({ factor }: { factor: ExpandedFactor }) => {
  const getContributionStyle = (contribution: string) => {
    switch (contribution) {
      case 'positive':
        return { icon: '✓', color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-500/10' };
      case 'negative':
        return { icon: '!', color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-500/10' };
      default:
        return { icon: '○', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' };
    }
  };
  
  const style = getContributionStyle(factor.contribution);
  
  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded", style.bg, style.color)}>
        {style.icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-foreground">{factor.name}</p>
        {factor.description && (
          <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{factor.description}</p>
        )}
      </div>
    </div>
  );
};

export function InsightBlock({
  headline,
  interpretation,
  confidence,
  disclaimer,
  priority = "low",
  dataSource,
  className,
  expandedContent,
}: InsightBlockProps) {
  const [expanded, setExpanded] = useState(false);
  const config = getPriorityConfig(priority);
  const hasExpandableContent = disclaimer || expandedContent;

  return (
    <div
      className={cn(
        "p-4 rounded-2xl bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950",
        "border border-slate-200/50 dark:border-slate-700/50",
        "hover:shadow-sm transition-all duration-200",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={cn("p-2 rounded-xl flex-shrink-0", config.bg)}>
          <div className={config.text}>{config.icon}</div>
        </div>
        
        <div className="flex-1 min-w-0">
          {/* Headline */}
          <h4 className="font-semibold text-foreground leading-tight mb-1">
            {headline}
          </h4>
          
          {/* One-line interpretation */}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {interpretation}
          </p>

          {/* Tags row */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {confidence !== undefined && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-background/50">
                {Math.round(confidence * 100)}% confidence
              </Badge>
            )}
            {dataSource && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-background/50">
                {dataSource}
              </Badge>
            )}
          </div>
        </div>

        {/* Expand toggle */}
        {hasExpandableContent && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1 rounded-lg hover:bg-muted/50 transition-colors flex-shrink-0"
            aria-label={expanded ? "Hide details" : "Show details"}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        )}
      </div>

      {/* Expanded content */}
      {expanded && hasExpandableContent && (
        <div className="mt-4 pt-4 border-t border-dashed border-muted/30 animate-fade-in space-y-4">
          
          {/* Metrics Section */}
          {expandedContent?.metrics && expandedContent.metrics.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <h5 className="text-xs font-semibold text-foreground">Key Metrics</h5>
              </div>
              <div className="bg-muted/20 rounded-lg p-2.5">
                {expandedContent.metrics.map((metric, idx) => (
                  <MetricRow key={idx} metric={metric} />
                ))}
              </div>
            </div>
          )}

          {/* Factors Section */}
          {expandedContent?.factors && expandedContent.factors.length > 0 && (
            <div>
              <h5 className="text-xs font-semibold text-foreground mb-2">Contributing Factors</h5>
              <div className="space-y-1">
                {expandedContent.factors.map((factor, idx) => (
                  <FactorRow key={idx} factor={factor} />
                ))}
              </div>
            </div>
          )}

          {/* Recommendations Section */}
          {expandedContent?.recommendations && expandedContent.recommendations.length > 0 && (
            <div>
              <h5 className="text-xs font-semibold text-foreground mb-2">💡 Recommendations</h5>
              <ul className="space-y-1">
                {expandedContent.recommendations.map((rec, idx) => (
                  <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <span className="text-primary mt-0.5">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Related Systems */}
          {expandedContent?.relatedSystems && expandedContent.relatedSystems.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground">🔗 Related:</span>
              {expandedContent.relatedSystems.map((system, idx) => (
                <Badge key={idx} variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                  {system}
                </Badge>
              ))}
            </div>
          )}

          {/* Last Updated */}
          {expandedContent?.lastUpdated && (
            <p className="text-[10px] text-muted-foreground">
              Last updated: {new Date(expandedContent.lastUpdated).toLocaleDateString()}
            </p>
          )}

          {/* Disclaimer */}
          {disclaimer && (
            <div className="pt-2 border-t border-dashed border-muted/20">
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                ⚠️ {disclaimer}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
