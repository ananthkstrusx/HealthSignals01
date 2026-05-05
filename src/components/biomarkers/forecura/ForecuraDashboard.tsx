
import React, { useRef, useState } from "react";
import LivePreview from "./LivePreview";
import SignalGraphs from "./SignalGraphs";
import BiomarkerCards from "./BiomarkerCards";
import CalibrationPanel from "./CalibrationPanel";
import LightingMonitor from "./LightingMonitor";
import { ExportPDFButton } from "@/components/biomarkers/modules/ExportPDFButton";
import { useAuth } from "@/contexts/AuthContext";
import RefinedBiomarkerInfoPanel from "./RefinedBiomarkerInfoPanel";
import { useRefinedBiomarkers } from "./hooks/useRefinedBiomarkers";

const ForecuraDashboard: React.FC = () => {
  const exportRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const [fitzType, setFitzType] = useState("III");
  const [lightingLux, setLightingLux] = useState<number>(300);
  const [realOds, setRealOds] = useState<{ R: number[]; G: number[]; B: number[]; Y: number[] } | undefined>();

  // Reusable biomarker hook for main and info panel data
  const {
    saveLoading,
    setSaveLoading,
    refined,
    biomarkerCards,
    formulaVersion,
    calibrationProfile,
    usedOds,
    currentLighting,
    lightingQuality,
    handleLightingChange,
  } = useRefinedBiomarkers(user, fitzType, undefined, lightingLux, realOds);

  return (
    <div className="w-full px-0 sm:px-2 py-2 flex flex-col gap-4">
      <ExportPDFButton exportRef={exportRef} />
      <div ref={exportRef} className="flex flex-col gap-4">
        {/* Top grid - Centered layout for scan window */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-6xl mx-auto">
          <div className="flex items-center justify-center">
            <LivePreview />
          </div>
          <div className="flex flex-col gap-4">
            <CalibrationPanel
              fitzType={fitzType}
              setFitzType={setFitzType}
              mi={refined.mi}
              gain={1.0}
              status="Calibrated"
            />
            <LightingMonitor 
              onLightingChange={handleLightingChange}
              showAdvancedMetrics={true}
            />
          </div>
        </div>
        
        {/* Enhanced Info Panel with lighting data */}
        <RefinedBiomarkerInfoPanel
          user={user}
          refined={refined}
          formulaVersion={formulaVersion}
          calibrationProfile={calibrationProfile}
          fitzType={fitzType}
          saveLoading={saveLoading}
          setSaveLoading={setSaveLoading}
        />
        
        {/* OD Signal graphs */}
        <SignalGraphs channels={usedOds} />
        
        {/* Refined biomarker output cards with lighting-adjusted confidence */}
        <BiomarkerCards biomarkers={biomarkerCards} />
      </div>
    </div>
  );
};

export default ForecuraDashboard;
