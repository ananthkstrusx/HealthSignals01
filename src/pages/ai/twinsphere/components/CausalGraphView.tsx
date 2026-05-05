import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { TwinSphereExportButton } from "./TwinSphereExportButton";
import { GitBranch, ArrowRight, Circle, AlertTriangle, Network, Database } from "lucide-react";

interface CausalGraphViewProps {
  patientId: string;
}

interface CausalNode {
  id: string;
  label: string;
  type: 'vital' | 'metabolic' | 'organ' | 'outcome';
}

interface CausalEdge {
  from: string;
  to: string;
  strength: number;
  direction: 'positive' | 'negative';
}

const PREAMBLE = {
  title: "Understanding the Causal Relationship Graph",
  description: "The Causal Relationship Graph visualizes how your health parameters influence each other based on physiological principles and your personal data patterns. Nodes represent health parameters categorized as: Vital (heart rate, BP, SpO2), Metabolic (glucose, cholesterol), Organ (system function), and Outcome (risk levels).",
  details: "Edges show causal relationships with direction (+positive or −negative correlation) and strength (% confidence). Positive direction means when the source parameter increases, the target increases. Negative direction means inverse correlation. Strength percentage indicates how strongly correlated the parameters are based on your data. Intervention Effects predict how lifestyle changes or medications may cascade through these relationships to improve outcomes."
};

export function CausalGraphView({ patientId }: CausalGraphViewProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  
  const { data: causalData, isLoading } = useQuery({
    queryKey: ["twinsphere-causal", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("twinsphere_causal_graph")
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

  // Only use data from database - no hardcoded defaults
  const nodes = (causalData?.graph_nodes as unknown as CausalNode[]) || [];
  const edges = (causalData?.graph_edges as unknown as CausalEdge[]) || [];
  const interventionEffects = (causalData?.intervention_effects as Record<string, any>) || {};

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'vital': return 'bg-blue-500/20 border-blue-500 text-blue-700 dark:text-blue-300';
      case 'metabolic': return 'bg-purple-500/20 border-purple-500 text-purple-700 dark:text-purple-300';
      case 'organ': return 'bg-green-500/20 border-green-500 text-green-700 dark:text-green-300';
      case 'outcome': return 'bg-red-500/20 border-red-500 text-red-700 dark:text-red-300';
      default: return 'bg-gray-500/20 border-gray-500';
    }
  };

  const getStrengthColor = (strength: number) => {
    if (strength >= 0.7) return 'text-green-500';
    if (strength >= 0.5) return 'text-yellow-500';
    return 'text-red-500';
  };

  if (isLoading) return <Skeleton className="h-[500px] w-full" />;

  // Show empty state if no data
  const hasData = nodes.length > 0 || edges.length > 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Preamble */}
      <TwinSphereSectionPreamble
        title={PREAMBLE.title}
        description={PREAMBLE.description}
        details={PREAMBLE.details}
        icon={<Network className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {!hasData ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="font-medium mb-2">No Causal Graph Data Available</h3>
            <p className="text-sm max-w-md mx-auto">
              Causal relationships will be generated as more health data is collected. 
              Complete multiple health scans to build your personalized causal graph.
            </p>
          </CardContent>
        </Card>
      ) : (
        /* Exportable Content */
        <div ref={contentRef}>
          <Card className="mb-4 sm:mb-6">
            <CardHeader className="px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <GitBranch className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    Causal Relationship Graph
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Understanding how health parameters influence each other</CardDescription>
                </div>
                <TwinSphereExportButton
                  sectionTitle="Causal Relationship Graph"
                  contentRef={contentRef}
                  fileName="twinsphere-causal-graph"
                />
              </div>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <Card>
              <CardHeader className="px-3 sm:px-6">
                <CardTitle className="text-base sm:text-lg">Health Parameters</CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                {nodes.length > 0 ? (
                  <div className="space-y-2">
                    {nodes.map(node => (
                      <div key={node.id} className={`flex items-center justify-between p-2 sm:p-3 rounded-lg border ${getNodeColor(node.type)}`}>
                        <div className="flex items-center gap-2">
                          <Circle className="h-3 w-3 fill-current" />
                          <span className="font-medium text-xs sm:text-sm">{node.label}</span>
                        </div>
                        <Badge variant="outline" className="capitalize text-xs">{node.type}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No health parameters available
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="px-3 sm:px-6">
                <CardTitle className="text-base sm:text-lg">Causal Relationships</CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                {edges.length > 0 ? (
                  <div className="space-y-2 sm:space-y-3 overflow-x-auto">
                    {edges.map((edge, idx) => {
                      const fromNode = nodes.find(n => n.id === edge.from);
                      const toNode = nodes.find(n => n.id === edge.to);
                      return (
                        <div key={idx} className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-muted/50 min-w-[260px]">
                          <div className="flex items-center gap-1 sm:gap-2 flex-1">
                            <span className="text-xs sm:text-sm font-medium truncate max-w-[80px] sm:max-w-none">{fromNode?.label || edge.from}</span>
                            <ArrowRight className={`h-3 w-3 sm:h-4 sm:w-4 shrink-0 ${edge.direction === 'positive' ? 'text-green-500' : 'text-red-500'}`} />
                            <span className="text-xs sm:text-sm font-medium truncate max-w-[80px] sm:max-w-none">{toNode?.label || edge.to}</span>
                          </div>
                          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                            <Badge variant={edge.direction === 'positive' ? 'default' : 'destructive'} className="text-xs">
                              {edge.direction === 'positive' ? '+' : '−'}
                            </Badge>
                            <span className={`text-xs sm:text-sm font-mono ${getStrengthColor(edge.strength)}`}>
                              {(edge.strength * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No causal relationships available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {Object.keys(interventionEffects).length > 0 && (
            <Card className="mt-4 sm:mt-6">
              <CardHeader className="px-3 sm:px-6">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Predicted Intervention Effects
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  How different interventions may affect your health parameters based on causal relationships
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="space-y-2 sm:space-y-3">
                  {Object.entries(interventionEffects).map(([intervention, effects]: [string, any]) => (
                    <div key={intervention} className="p-3 sm:p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-2">
                        <h4 className="font-semibold capitalize text-primary text-sm sm:text-base">
                          {intervention.replace(/_/g, ' ')}
                        </h4>
                        {effects.confidence && (
                          <Badge variant="outline" className="text-xs w-fit">
                            {(effects.confidence * 100).toFixed(0)}% confidence
                          </Badge>
                        )}
                      </div>
                      {effects.description && (
                        <p className="text-xs sm:text-sm text-muted-foreground mb-2">{effects.description}</p>
                      )}
                      {effects.impact && (
                        <div className="text-xs sm:text-sm font-medium text-green-600 dark:text-green-400 bg-green-500/10 px-2 sm:px-3 py-1.5 rounded inline-block">
                          {effects.impact}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
