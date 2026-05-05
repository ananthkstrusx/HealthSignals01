import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useMLAccess } from "@/hooks/useMLAccess";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Helmet } from "react-helmet";

const CancerLLMMLInterpretation: React.FC = () => {
  const { user } = useAuth();
  const { hasMLAccess, loading: permissionsLoading } = useMLAccess();
  const [sessions, setSessions] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  const [sessionName, setSessionName] = useState("");
  const [baseModel, setBaseModel] = useState("LLaMA");
  const [tuningType, setTuningType] = useState("llm_insights");
  const [target, setTarget] = useState("clinical_nlp");

  const load = async () => {
    if (!user) return;
    const { data, error } = await (supabase as any)
      .from("ai_cancer_llm_tuning_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (!error) setSessions(data || []);
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const create = async () => {
    if (!user) return;
    setCreating(true);

    // Validate tuning type against DB check constraint values
    const val = (tuningType || '').trim().toLowerCase();
    const allowedTypes = ['llm_insights', 'ml_refinement', 'hybrid_orchestration'];
    if (!allowedTypes.includes(val)) {
      toast.error(`Invalid tuning type. Allowed: ${allowedTypes.join(', ')}`);
      setCreating(false);
      return;
    }

    const { error } = await (supabase as any).from("ai_cancer_llm_tuning_sessions").insert({
      user_id: user.id,
      session_name: sessionName || "Cancer LLM Interpretation",
      base_model: baseModel,
      tuning_type: val,
      target_capability: target,
      training_status: "initializing",
    });

    if (error) {
      console.error(error);
      toast.error(error.message || "Failed to create session");
    } else {
      toast.success("Session created");
      setSessionName("");
      await load();
    }
    setCreating(false);
  };

  const estimateSpend = (s: any) => {
    const epochs = s.total_epochs ?? 10;
    const batch = s.batch_size ?? 32;
    const tokens = s.max_tokens ?? 2048;
    const base = String(s.base_model || '').toLowerCase();
    const priceMap: Record<string, number> = { llama: 0.0005, mistral: 0.0004, "phi-4": 0.0006 };
    const price = priceMap[base] ?? 0.0005; // USD per 1K tokens
    const totalTokens = epochs * batch * tokens;
    const cost = (totalTokens / 1000) * price;
    return Number(cost.toFixed(4));
  };

  const startTraining = async (sessionId: string) => {
    try {
      const { data, error } = await (supabase as any).functions.invoke('cancer-llm-training', {
        body: { sessionId, action: 'start_training' }
      });
      if (error) throw error;
      toast.success('Training started');
      await load();
      // Light polling for a short time to reflect progress
      const interval = setInterval(load, 2000);
      setTimeout(() => clearInterval(interval), 60000);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'Failed to start training');
    }
  };

  return (
    <div className="space-y-4">
      <Helmet>
        <title>Cancer LLM Interpretation Sessions | AI Cancer Intelligence</title>
        <meta name="description" content="Create and start Cancer LLM interpretation sessions with live progress and cost estimates." />
        <link rel="canonical" href="/ai/cancer-intelligence" />
      </Helmet>
      <h1 className="sr-only">Cancer LLM Interpretation Sessions</h1>
      {!hasMLAccess && (
        <Card>
          <CardHeader>
            <CardTitle>Restricted Access</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Only authorized users may create or view tuning sessions.
          </CardContent>
        </Card>
      )}

      {hasMLAccess && (
        <Card>
          <CardHeader>
            <CardTitle>New Tuning Session</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Session Name</Label>
                <Input value={sessionName} onChange={(e) => setSessionName(e.target.value)} placeholder="Session name" />
              </div>
              <div>
                <Label>Base Model</Label>
                <Input value={baseModel} onChange={(e) => setBaseModel(e.target.value)} placeholder="LLaMA / Mistral" />
              </div>
              <div>
                <Label>Tuning Type</Label>
                <Select value={tuningType} onValueChange={setTuningType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select tuning type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="llm_insights">LLM Insights</SelectItem>
                    <SelectItem value="ml_refinement">ML Refinement</SelectItem>
                    <SelectItem value="hybrid_orchestration">Hybrid Orchestration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Target Capability</Label>
                <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="clinical_nlp / orchestration" />
              </div>
            </div>
            <div>
              <Button onClick={create} disabled={creating}>Create Session</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {hasMLAccess && (
        <Card>
          <CardHeader>
            <CardTitle>My Tuning Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {sessions.length === 0 ? (
              <div className="text-muted-foreground">No sessions yet.</div>
            ) : (
              sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between border rounded p-2">
                  <div>
                    <div className="font-medium">{s.session_name}</div>
                    <div className="text-muted-foreground">
                      {s.base_model} • {s.tuning_type} • {s.target_capability}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Progress: {s.training_progress ?? 0}% • Epoch: {s.current_epoch ?? 0}/{s.total_epochs ?? 10}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Est. Spend: ${estimateSpend(s)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs capitalize">{s.training_status}</div>
                    <Button size="sm" onClick={() => startTraining(s.id)} disabled={s.training_status === 'training'}>
                      {s.training_status === 'training' ? 'Training…' : 'Start Training'}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CancerLLMMLInterpretation;
