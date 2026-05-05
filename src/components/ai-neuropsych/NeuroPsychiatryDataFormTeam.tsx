
import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { RealTimeNeuroPsychInputs } from "@/hooks/ai-neuropsych/useNeuroPsychFormulae";

interface UserOption {
  id: string;
  name: string;
  email?: string;
}

const initialBio: RealTimeNeuroPsychInputs = {
  eeg: { theta: [0,0,0,0], alpha: [0,0,0,0], beta: [0,0,0,0] },
  ecg: { lf: 0, hf: 0, sdnn: 0 },
  speech: { negativeWords: 0, totalWords: 0, speechRate: 0 },
  facial: { deltaFau: [0,0,0], baselineFau: [0,0,0] },
  weights: { w1: 1, w2: 1, w3: 1, w4: 1 }
};

export default function NeuroPsychiatryDataFormTeam({ onSubmit }: { onSubmit?: () => void }) {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [form, setForm] = useState<RealTimeNeuroPsychInputs>(initialBio);
  const [submitting, setSubmitting] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    setLoadingUsers(true);
    // SECURITY FIX: Fetch patient list from user_roles table
    supabase
      .from("user_roles")
      .select("user_id, role")
      .eq("role", "patient")
      .then(async ({ data: rolesData, error: rolesError }) => {
        if (rolesError) {
          setLoadingUsers(false);
          console.error("Error fetching patient roles:", rolesError);
          return;
        }

        const patientIds = (rolesData || []).map(r => r.user_id);

        if (patientIds.length === 0) {
          setLoadingUsers(false);
          setUsers([]);
          return;
        }

        // Fetch profiles for patients
        const { data, error } = await supabase
          .from("profiles")
          .select("id, first_name, last_name, email")
          .in("id", patientIds)
          .order("last_name", { ascending: true });

        setLoadingUsers(false);
        if (data) {
          setUsers(
            data.map((u: any) => ({
              id: u.id,
              name: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email || u.id,
              email: u.email,
            }))
          );
        }
        if (error) {
          toast({ title: "Could not load patients", description: error.message, variant: "destructive" });
        }
      });
  }, []);

  const handleChange = (
    section: keyof RealTimeNeuroPsychInputs,
    key: string,
    idx: number | null,
    value: string
  ) => {
    setForm((prev) => {
      const update = { ...prev };
      if (
        section === "eeg" ||
        section === "facial"
      ) {
        if (idx !== null && update[section] && key in update[section]!) {
          (update[section] as any)[key][idx] = Number(value);
        }
      } else if (section === "ecg" || section === "speech" || section === "weights") {
        if (update[section]) {
          (update[section] as any)[key] = Number(value);
        }
      }
      return update;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      toast({ title: "Please select a patient", variant: "destructive" });
      return;
    }
    setSubmitting(true);

    const payload = {
      user_id: selectedUser,
      scan_type: "neuropsych_team",
      biomarkers: form as any,
    };

    const { error } = await supabase.from("ai_biomarker_readings").insert([payload]);
    setSubmitting(false);

    if (error) {
      toast({
        title: "Error submitting data",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Successfully saved neuropsychiatric data!",
        description: "The entry has been stored for the selected patient."
      });
      setForm(initialBio);
      setSelectedUser("");
      if (onSubmit) onSubmit();
    }
  };

  const arrFields = (
    section: string, arr: number[], parent: keyof RealTimeNeuroPsychInputs
  ) => arr.map((v, i) => (
    <input
      key={i}
      type="number"
      value={v}
      className="border px-2 py-1 rounded w-16 text-xs"
      onChange={e => handleChange(parent, section, i, e.target.value)}
    />
  ));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enter Neuropsychiatric Data for Patient</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-semibold mb-1">Select Patient:</label>
            <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} className="border px-2 py-1 rounded w-full">
              <option value="">-- Choose Patient --</option>
              {users.map(u =>
                <option key={u.id} value={u.id}>{u.name} {u.email ? `(${u.email})` : ""}</option>
              )}
            </select>
            {loadingUsers && <div className="text-xs text-muted-foreground mt-1">Loading patients...</div>}
          </div>
          <div>
            <div className="font-semibold mb-1">EEG Data:</div>
            <div className="flex flex-col gap-1">
              <div className="flex gap-2 items-center text-xs">
                <span>Theta:</span> {arrFields("theta", form.eeg?.theta ?? [], "eeg")}
              </div>
              <div className="flex gap-2 items-center text-xs">
                <span>Alpha:</span> {arrFields("alpha", form.eeg?.alpha ?? [], "eeg")}
              </div>
              <div className="flex gap-2 items-center text-xs">
                <span>Beta:</span> {arrFields("beta", form.eeg?.beta ?? [], "eeg")}
              </div>
            </div>
          </div>
          <div>
            <div className="font-semibold mb-1">ECG Data:</div>
            <div className="flex gap-2">
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="LF"
                value={form.ecg?.lf} onChange={e => handleChange("ecg", "lf", null, e.target.value)} />
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="HF"
                value={form.ecg?.hf} onChange={e => handleChange("ecg", "hf", null, e.target.value)} />
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="SDNN"
                value={form.ecg?.sdnn} onChange={e => handleChange("ecg", "sdnn", null, e.target.value)} />
            </div>
          </div>
          <div>
            <div className="font-semibold mb-1">Speech Data:</div>
            <div className="flex gap-2">
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="Negative Words"
                value={form.speech?.negativeWords} onChange={e=>handleChange("speech","negativeWords",null,e.target.value)} />
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="Total Words"
                value={form.speech?.totalWords} onChange={e=>handleChange("speech","totalWords",null,e.target.value)} />
              <input type="number" className="border px-2 py-1 rounded w-20" placeholder="Speech Rate"
                value={form.speech?.speechRate} onChange={e=>handleChange("speech","speechRate",null,e.target.value)} />
            </div>
          </div>
          <div>
            <div className="font-semibold mb-1">Facial Data:</div>
            <div className="flex flex-col gap-1">
              <div className="flex gap-2 items-center text-xs">
                <span>Delta FAU:</span> {arrFields("deltaFau", form.facial?.deltaFau ?? [], "facial")}
              </div>
              <div className="flex gap-2 items-center text-xs">
                <span>Baseline FAU:</span> {arrFields("baselineFau", form.facial?.baselineFau ?? [], "facial")}
              </div>
            </div>
          </div>
          <div>
            <div className="font-semibold mb-1">Weights:</div>
            <div className="flex gap-2">
              <input type="number" className="border px-2 py-1 rounded w-14" placeholder="w1"
                value={form.weights?.w1} onChange={e=>handleChange("weights","w1",null,e.target.value)} min={0} />
              <input type="number" className="border px-2 py-1 rounded w-14" placeholder="w2"
                value={form.weights?.w2} onChange={e=>handleChange("weights","w2",null,e.target.value)} min={0} />
              <input type="number" className="border px-2 py-1 rounded w-14" placeholder="w3"
                value={form.weights?.w3} onChange={e=>handleChange("weights","w3",null,e.target.value)} min={0} />
              <input type="number" className="border px-2 py-1 rounded w-14" placeholder="w4"
                value={form.weights?.w4} onChange={e=>handleChange("weights","w4",null,e.target.value)} min={0} />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={submitting || !selectedUser}>
            {submitting ? "Submitting..." : "Save Data for Patient"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
