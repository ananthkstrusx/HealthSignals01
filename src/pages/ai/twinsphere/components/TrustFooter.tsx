import { Badge } from "@/components/ui/badge";
import { Shield, AlertCircle, Database } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrustFooterProps {
  className?: string;
  showDataSources?: boolean;
}

const dataSources = [
  { name: "AcuVital One Core", description: "AI biomarker analysis engine" },
  { name: "Diagnostic Data", description: "Medical test and imaging results" },
  { name: "EMR (Not Active)", description: "Electronic Medical Records integration" },
  { name: "TwinSphere", description: "Digital twin model" },
];

export function TrustFooter({ className, showDataSources = true }: TrustFooterProps) {
  return (
    <div
      className={cn(
        "mt-6 p-4 rounded-2xl",
        "bg-gradient-to-r from-slate-100/80 via-slate-50/50 to-slate-100/80",
        "dark:from-slate-900/80 dark:via-slate-950/50 dark:to-slate-900/80",
        "border border-slate-200/50 dark:border-slate-700/50",
        className
      )}
    >
      {/* Main disclaimer */}
      <div className="flex items-center justify-center gap-2 text-center">
        <Shield className="h-4 w-4 text-teal-500 flex-shrink-0" />
        <p className="text-xs text-muted-foreground">
          <span className="font-medium">AI Estimation</span>
          <span className="mx-1.5">•</span>
          <span>Not a Diagnosis</span>
          <span className="mx-1.5">•</span>
          <span>For Screening Only</span>
        </p>
      </div>

      {/* Data sources */}
      {showDataSources && (
        <div className="mt-3 pt-3 border-t border-dashed border-muted/30">
          <div className="flex items-center justify-center gap-1.5 mb-2">
            <Database className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">
              Data Sources
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {dataSources.map((source) => (
              <Badge
                key={source.name}
                variant="outline"
                className="text-[10px] px-2 py-0.5 bg-background/50 hover:bg-background cursor-help"
                title={source.description}
              >
                {source.name}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Compliance note */}
      <div className="mt-3 pt-3 border-t border-dashed border-muted/30 flex items-center justify-center gap-2">
        <AlertCircle className="h-3 w-3 text-amber-500" />
        <p className="text-[10px] text-muted-foreground text-center">
          Compliant with HIPAA, PDPA (Malaysia), and applicable healthcare data regulations
        </p>
      </div>
    </div>
  );
}
