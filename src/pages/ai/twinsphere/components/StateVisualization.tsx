import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TwinSphereModel, OrganSystem } from "../hooks/useTwinSphereModel";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { TwinSphereExportButton } from "./TwinSphereExportButton";
import { Heart, Wind, Activity, Brain, Droplets, Pill, ArrowRight, Layers } from "lucide-react";

interface StateVisualizationProps {
  model: TwinSphereModel;
  patientId: string;
}

const organIcons: Record<string, React.ReactNode> = {
  cardiovascular: <Heart className="h-5 w-5 sm:h-6 sm:w-6" />,
  respiratory: <Wind className="h-5 w-5 sm:h-6 sm:w-6" />,
  metabolic: <Activity className="h-5 w-5 sm:h-6 sm:w-6" />,
  neurological: <Brain className="h-5 w-5 sm:h-6 sm:w-6" />,
  renal: <Droplets className="h-5 w-5 sm:h-6 sm:w-6" />,
  hepatic: <Pill className="h-5 w-5 sm:h-6 sm:w-6" />,
};

const couplingPairs = [
  { from: "cardiovascular", to: "respiratory", label: "Cardio-Respiratory" },
  { from: "cardiovascular", to: "metabolic", label: "Cardio-Metabolic" },
  { from: "metabolic", to: "hepatic", label: "Metabolic-Hepatic" },
  { from: "neurological", to: "cardiovascular", label: "Neuro-Cardiac" },
  { from: "renal", to: "metabolic", label: "Renal-Metabolic" },
];

const PREAMBLE = {
  title: "Understanding Your Physiology State Vector",
  description: "Your Physiology State Vector is a real-time, multi-dimensional representation of your body's interconnected organ systems. This data is derived from VitalFusion AI screenings, wearable device readings (Apple Health, Google Fit, Oura Ring), clinical lab results, and historical health records.",
  details: "Each organ system score (0-100) reflects current function: ≥80 = healthy (green), 65-79 = moderate concern (yellow), <65 = needs attention (red). Inter-System Coupling shows how changes in one system affect others (e.g., cardiovascular stress impacts respiratory function). The Stability Index is your overall health score combining all systems weighted by clinical importance."
};

export function StateVisualization({ model, patientId }: StateVisualizationProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  
  const { data: snapshot, isLoading } = useQuery({
    queryKey: ["twinsphere-snapshot", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("twinsphere_state_snapshots")
        .select("*")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  const organSystems = model.organ_systems as Record<string, OrganSystem>;
  const coupling = (snapshot?.inter_system_coupling as Record<string, number>) || {};

  const getScoreColor = (score: number) => {
    if (score >= 80) return "from-green-500 to-emerald-500";
    if (score >= 65) return "from-yellow-500 to-amber-500";
    return "from-red-500 to-rose-500";
  };

  const getCouplingStrength = (key: string) => {
    const strength = coupling[key] || 0.5;
    if (strength >= 0.75) return { label: "Strong", color: "text-green-500" };
    if (strength >= 0.5) return { label: "Moderate", color: "text-yellow-500" };
    return { label: "Weak", color: "text-red-500" };
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[200px] w-full" />
        <Skeleton className="h-[300px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Preamble */}
      <TwinSphereSectionPreamble
        title={PREAMBLE.title}
        description={PREAMBLE.description}
        details={PREAMBLE.details}
        icon={<Layers className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Exportable Content */}
      <div ref={contentRef}>
        {/* Stability Index Header */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader className="pb-3 px-3 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base sm:text-lg">Physiological State Vector</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Real-time multi-organ system status and inter-system coupling
                </CardDescription>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3">
                <div className="text-right">
                  <div className="text-2xl sm:text-3xl font-bold">
                    {snapshot?.stability_index?.toFixed(1) || '—'}
                  </div>
                  <div className="text-xs text-muted-foreground">Stability Index</div>
                </div>
                <TwinSphereExportButton
                  sectionTitle="Physiology State Vector"
                  contentRef={contentRef}
                  fileName="twinsphere-physiology-state"
                />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Organ System Visualization */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
          {Object.entries(organSystems).map(([key, organ]) => (
            <Card key={key} className="relative overflow-hidden">
              <div 
                className={`absolute inset-0 bg-gradient-to-br ${getScoreColor(organ.score)} opacity-10`}
              />
              <CardContent className="p-3 sm:p-4 relative">
                <div className="flex items-center gap-2 sm:gap-3 mb-3">
                  <div className={`p-1.5 sm:p-2 rounded-lg bg-gradient-to-br ${getScoreColor(organ.score)} text-white`}>
                    {organIcons[key] || <Activity className="h-5 w-5 sm:h-6 sm:w-6" />}
                  </div>
                  <div>
                    <div className="font-semibold text-sm sm:text-base">{organ.name}</div>
                    <div className="text-xl sm:text-2xl font-bold">{organ.score.toFixed(0)}</div>
                  </div>
                </div>
                
                <div className="space-y-1.5 sm:space-y-2">
                  {Object.entries(organ.parameters).map(([param, value]) => (
                    <div key={param} className="flex justify-between items-center text-xs sm:text-sm">
                      <span className="text-muted-foreground capitalize truncate max-w-[60%]">
                        {param.replace(/_/g, ' ').slice(0, 15)}
                      </span>
                      <span className="font-medium tabular-nums">
                        {typeof value === 'number' ? value.toFixed(1) : value}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Inter-System Coupling */}
        <Card>
          <CardHeader className="px-3 sm:px-6">
            <CardTitle className="text-base sm:text-lg">Inter-System Coupling</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Physiological relationships between organ systems
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
            <div className="space-y-2 sm:space-y-3 overflow-x-auto">
              {couplingPairs.map((pair) => {
                const couplingKey = `${pair.from}_${pair.to}`.replace('cardiovascular', 'cardio');
                const strength = getCouplingStrength(couplingKey);
                const value = coupling[couplingKey] || 0.5;
                
                return (
                  <div 
                    key={pair.label} 
                    className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-muted/50 min-w-[280px]"
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="flex items-center gap-1 sm:gap-2">
                        <div className="p-1 sm:p-1.5 rounded bg-primary/10">
                          {organIcons[pair.from]}
                        </div>
                        <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                        <div className="p-1 sm:p-1.5 rounded bg-primary/10">
                          {organIcons[pair.to]}
                        </div>
                      </div>
                      <span className="font-medium text-xs sm:text-sm">{pair.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`${strength.color} text-xs`}>
                        {strength.label}
                      </Badge>
                      <span className="text-xs sm:text-sm font-mono">
                        {(value * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Snapshot Info */}
        {snapshot && (
          <Card className="mt-4 sm:mt-6">
            <CardContent className="pt-4 px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs sm:text-sm text-muted-foreground gap-1">
                <span>Source: {snapshot.snapshot_source}</span>
                <span>
                  Last updated: {new Date(snapshot.created_at).toLocaleString()}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
