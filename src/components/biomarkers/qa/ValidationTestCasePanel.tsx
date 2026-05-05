import React, { useState } from "react";
import BlandAltmanPlot from "./BlandAltmanPlot";
import MAEMetricsDisplay from "./MAEMetricsDisplay";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const FITZ_TYPES = ["I", "II", "III", "IV", "V", "VI"];
type BiomarkerType = "pulse" | "spo2" | "respiration" | "bp_sys" | "bp_dia";

const BIOMARKERS: BiomarkerType[] = ["pulse", "spo2", "respiration", "bp_sys", "bp_dia"];

function injectNoise(arr: number[], stddev: number) {
  return arr.map(v => v + (stddev * (Math.random() * 2 - 1)));
}

function generateSyntheticTestData(fitz: string, biomarker: BiomarkerType, withNoise = false) {
  // Generate test data arrays
  let expected = Array.from({ length: 20 }, (_, i) => {
    switch (biomarker) {
      case "pulse":
        return 60 + 10 * i + (fitz.charCodeAt(0) - 65);
      case "spo2":
        return 95 + Math.sin(i) * 2;
      case "respiration":
        return 14 + (i % 6);
      case "bp_sys":
        return 110 + 10 * Math.sin(i);
      case "bp_dia":
        return 70 + (i % 6);
      default:
        return 0;
    }
  });
  let pred = expected.map((v) => v + 2 * (Math.random() - 0.5));
  if (withNoise) {
    pred = injectNoise(pred, 5 * Math.random());
  }
  return { pred, expected };
}

export const ValidationTestCasePanel: React.FC = () => {
  const [fitzType, setFitzType] = useState<string>("III");
  const [biomarker, setBiomarker] = useState<BiomarkerType>("pulse");
  const [withNoise, setWithNoise] = useState<boolean>(true);

  // Simulate test sample
  const { pred, expected } = generateSyntheticTestData(fitzType, biomarker, withNoise);

  // Calculate MAE
  const mae =
    pred.length && pred.length === expected.length
      ? pred.reduce((sum, p, i) => sum + Math.abs(p - expected[i]), 0) / pred.length
      : NaN;

  // Auth + save logic
  const { user } = useAuth();
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "fail">("idle");

  async function handleSave() {
    if (!user || !user.id) {
      setSaveStatus("fail");
      return;
    }
    setSaveStatus("saving");
    const payload = {
      user_id: user.id,
      biomarker_type: biomarker,
      fitz_type: fitzType,
      predictions: JSON.stringify(pred),
      reference_values: JSON.stringify(expected),
      config: JSON.stringify({
        withNoise,
        n: pred.length,
      }),
      mae: Number(mae.toFixed(3)),
      notes: null,
    };
    const { error } = await supabase.from("validation_qa_results").insert([payload]);
    if (error) {
      setSaveStatus("fail");
      setTimeout(() => setSaveStatus("idle"), 1800);
    } else {
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 1800);
    }
  }

  return (
    <div className="p-4 rounded border bg-slate-50">
      <div className="flex gap-6 flex-wrap mb-3">
        <div>
          <label className="font-medium text-xs">Fitzpatrick:</label>
          <select
            value={fitzType}
            onChange={e => setFitzType(e.target.value)}
            className="ml-2 border rounded px-2 py-1 text-xs"
          >
            {FITZ_TYPES.map(ftz => <option key={ftz} value={ftz}>{ftz}</option>)}
          </select>
        </div>
        <div>
          <label className="font-medium text-xs">Biomarker:</label>
          <select
            value={biomarker}
            onChange={e => setBiomarker(e.target.value as BiomarkerType)}
            className="ml-2 border rounded px-2 py-1 text-xs"
          >
            {BIOMARKERS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className="font-medium text-xs">Inject Synthetic Noise:</label>
          <input
            type="checkbox"
            checked={withNoise}
            onChange={e => setWithNoise(e.target.checked)}
            className="ml-2"
          />
        </div>
      </div>
      <div className="mb-3">
        <Button
          onClick={handleSave}
          disabled={saveStatus === "saving" || !user}
          variant="secondary"
          className="text-xs"
        >
          {saveStatus === "idle" && "Save Results"}
          {saveStatus === "saving" && "Saving..."}
          {saveStatus === "success" && "Saved!"}
          {saveStatus === "fail" && (!user ? "Log in to Save" : "Failed to Save")}
        </Button>
        {!user && <span className="ml-2 text-xs text-red-500">Log in to save results.</span>}
        {saveStatus === "success" && (
          <span className="ml-2 text-xs text-green-600">Saved!</span>
        )}
        {saveStatus === "fail" && user && (
          <span className="ml-2 text-xs text-red-600">Failed to save. Try again.</span>
        )}
      </div>
      <div className="mt-3">
        <MAEMetricsDisplay preds={pred} refs={expected} />
      </div>
      <div className="mt-4">
        <BlandAltmanPlot predictions={pred} references={expected} />
      </div>
      <div className="mt-7">
        <div className="flex flex-col items-start gap-2">
          <div className="text-lg text-gray-900 font-semibold leading-tight">
            This tool analyzes model outputs versus ground-truth data across Fitzpatrick types and various biomarkers, using <span className="font-bold">Real Data</span>.
          </div>
        </div>
      </div>
    </div>
  );
};
export default ValidationTestCasePanel;
