
import React from "react";
import { useToast } from "@/components/ui/use-toast";
import { persistBiomarkerResultsToSupabase } from "./utils/supabasePersistence";

type Props = {
  user: { id: string } | null;
  refined: any;
  formulaVersion: string;
  calibrationProfile: any;
  fitzType: string;
  saveLoading: boolean;
  setSaveLoading: (b: boolean) => void;
};

const RefinedBiomarkerInfoPanel: React.FC<Props> = ({
  user,
  refined,
  formulaVersion,
  calibrationProfile,
  fitzType,
  saveLoading,
  setSaveLoading,
}) => {
  const { toast } = useToast();

  async function handleSaveResults() {
    if (!user?.id) {
      toast({ title: "Error", description: "You must be logged in to save results", variant: "destructive" });
      return;
    }
    setSaveLoading(true);
    const { error } = await persistBiomarkerResultsToSupabase(
      user.id,
      refined,
      {
        formulaVersion,
        calibrationProfile,
        fitzType,
      }
    );
    setSaveLoading(false);
    if (error) {
      toast({
        title: "Error saving results",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Results Saved",
        description: "Your refined biomarker readings were saved.",
        variant: "default",
      });
    }
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-800">
      <div>
        <b>Hybrid Optical–Biophysical Modeling</b>, <b>Melanin-Aware Calibration</b>, and
        <b> SpectroTemporal Pressure Index (STPI)</b>
        were used to estimate biomarkers:
      </div>
      <div className="mt-2 text-xs">
        <b>HbIndex<sub>custom</sub>:</b> {refined.hbIndexCustom} <span className="mx-2">|</span>
        <b>MI:</b> {refined.mi}
        <span className="mx-2">|</span>
        <b>STPI:</b> {refined.stpi}
      </div>
      <button
        onClick={handleSaveResults}
        className="mt-4 px-4 py-2 rounded bg-green-600 hover:bg-green-700 text-white font-semibold shadow-sm"
        disabled={saveLoading}
      >
        {saveLoading ? "Saving..." : "Save Refined Results"}
      </button>
    </div>
  );
};

export default RefinedBiomarkerInfoPanel;
