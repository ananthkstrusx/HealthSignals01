import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Database } from "lucide-react";

interface SymptomsOrchestratorPanelProps {
  symptoms?: string[];
}

export const SymptomsOrchestratorPanel: React.FC<SymptomsOrchestratorPanelProps> = ({ symptoms = [] }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [sources, setSources] = useState<{ encounters: boolean; clinical_notes: boolean; vitals: boolean }>({
    encounters: true,
    clinical_notes: true,
    vitals: true,
  });

  const selectedSources = useMemo(() => Object.entries(sources).filter(([, v]) => v).map(([k]) => k), [sources]);

  const handleRun = async () => {
    if (symptoms.length === 0) {
      toast.error("Please add symptoms on the AI Analysis tab first");
      return;
    }

    try {
      setIsRunning(true);
      setResult(null);

      const { data, error } = await supabase.functions.invoke("symptoms-orchestrator", {
        body: {
          symptoms,
          sources: selectedSources,
        },
      });

      if (error) {
        console.error("Orchestrator error:", error);
        toast.error(error.message || "Orchestration failed");
        return;
      }

      setResult(data);
      toast.success("Symptoms Orchestration completed");
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to run orchestrator");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Symptoms Orchestrator
          </CardTitle>
          <div className="text-sm text-muted-foreground">
            Fuses encounters, clinical notes, and vitals with agentic symptom analysis. Restricted access.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Sources: {selectedSources.length}</Badge>
          <Button onClick={handleRun} disabled={isRunning || symptoms.length === 0}>
            {isRunning ? "Running..." : "Start Orchestration"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={sources.encounters}
              onChange={(e) => setSources((s) => ({ ...s, encounters: e.target.checked }))}
            />
            <span>Encounters</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={sources.clinical_notes}
              onChange={(e) => setSources((s) => ({ ...s, clinical_notes: e.target.checked }))}
            />
            <span>Clinical Notes</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={sources.vitals}
              onChange={(e) => setSources((s) => ({ ...s, vitals: e.target.checked }))}
            />
            <span>Vitals</span>
          </label>
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Input Symptoms</div>
          {symptoms.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {symptoms.map((s, i) => (
                <Badge key={i} variant="outline">{s}</Badge>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">No symptoms provided</div>
          )}
        </div>

        {result && (
          <div className="space-y-4">
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Workflow</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <div><span className="text-muted-foreground">ID:</span> {result.workflow_id}</div>
                  <div><span className="text-muted-foreground">Status:</span> {result.workflow_status}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Confidence</CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  {(result.summary?.overall_confidence ?? 0).toFixed(2)}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Risk Level</CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  {result.summary?.risk_level || "n/a"}
                </CardContent>
              </Card>
            </div>

            {Array.isArray(result.summary?.top_conditions) && result.summary.top_conditions.length > 0 && (
              <div>
                <div className="text-sm font-medium mb-2">Top Differential Diagnoses</div>
                <div className="flex flex-wrap gap-2">
                  {result.summary.top_conditions.map((c: any, idx: number) => (
                    <Badge key={idx} variant="secondary">{c.name} ({Math.round((c.probability || 0) * 100)}%)</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
