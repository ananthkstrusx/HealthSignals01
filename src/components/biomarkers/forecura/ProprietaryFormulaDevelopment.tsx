
import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRefinedBiomarkers } from "./hooks/useRefinedBiomarkers";
import ValidationsQAModule from "@/components/biomarkers/qa/ValidationsQAModule";
import { useLabCalibration } from "./hooks/useLabCalibration";

// Simple hash function for result deduplication
function getResultHash(result: object) {
  return JSON.stringify(result)
    .split("")
    .reduce((a, c) => ((a << 5) - a) + c.charCodeAt(0), 0);
}

const formulaSections = [
  {
    title: "1. Hybrid Optical-Biophysical Modeling",
    text: (
      <>
        <div>
          Instead of relying solely on standard ratios (like <code>OD660/OD540</code>), we define compound indices that blend:
          <ul className="list-disc ml-6">
            <li>Spectral absorption differentials</li>
            <li>Pulse waveform morphology</li>
            <li>Skin tone–normalized reflectance</li>
          </ul>
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          HbIndex<sub>custom</sub> = α · (OD<sub>660</sub> - OD<sub>470</sub>) / OD<sub>540</sub> + β · PulseSkewness
        </div>
        <div className="text-xs text-slate-600">
          Where α and β are empirically tuned weights based on skin tone clusters.
        </div>
      </>
    )
  },
  {
    title: "2. Melanin-Aware Calibration Curves",
    text: (
      <>
        <div>
          Use a melanin index (MI) to dynamically adjust biomarker estimation:
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          MI = (OD<sub>660</sub> - OD<sub>470</sub>) / (OD<sub>660</sub> + OD<sub>470</sub>)
        </div>
        <div>
          Then apply a piecewise calibration function:
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          Hb<sub>final</sub> = f<sub>MI</sub>(HbIndex<sub>custom</sub>)
        </div>
        <div className="text-xs text-slate-600">
          Where f<sub>MI</sub> is a learned mapping per Fitzpatrick type.
        </div>
      </>
    )
  },
  {
    title: "3. Temporal–Spectral Fusion for Blood Pressure",
    text: (
      <>
        <div>
          Instead of using just PTT, define a SpectroTemporal Pressure Index (STPI):
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          STPI = γ·PTT + δ·d(OD<sub>660</sub>)/dt + ε·PulseEntropy
        </div>
        <div className="text-xs text-slate-600">
          This blends vessel elasticity, hemoglobin kinetics, and waveform complexity.
        </div>
      </>
    )
  },
  {
    title: "4. Cholesterol Proxy via Blue Reflectance Texture",
    text: (
      <>
        <div>
          Define a Lipid Reflectance Index (LRI):
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          LRI = mean(OD<sub>470</sub>) / stddev(∇OD<sub>470</sub>)
        </div>
        <div className="text-xs text-slate-600">
          This captures diffuse reflectance and microtexture — potentially correlating with lipid deposits.
        </div>
      </>
    )
  },
  {
    title: "5. Model Personalization Layer",
    text: (
      <>
        <div>
          Add a user-specific calibration vector:
        </div>
        <div className="my-2 font-mono rounded bg-slate-100 px-2 py-1">
          <b>C<sub>u</sub> = [age, BMI, skin tone, baseline HR]</b>
        </div>
        <div>
          Use this vector to modulate all biomarker outputs via a lightweight neural net or regression layer.
        </div>
        <div className="text-xs text-slate-600">
          The formulas above all leverage this personalization for improved accuracy in the computed values.
        </div>
      </>
    )
  }
];

// Accept optional prop for external labCalibration
interface ProprietaryFormulaDevelopmentProps {
  labCalibration?: { hemoglobin?: number; hbA1c?: number };
  realOds?: { R: number[]; G: number[]; B: number[]; Y: number[] };
}

const ProprietaryFormulaDevelopment: React.FC<ProprietaryFormulaDevelopmentProps> = ({ 
  labCalibration: propLabCalibration,
  realOds 
}) => {
  const { user } = useAuth();
  const [fitzType, setFitzType] = useState("III");

  // Use external labCalibration if provided (from global), else fallback to hook (for compatibility)
  const [labCalibration] = useLabCalibration();
  const finalLabCalibration = propLabCalibration ?? labCalibration;

  // Pass finalLabCalibration and realOds into useRefinedBiomarkers
  const {
    refined,
    formulaVersion,
    calibrationProfile,
    saveLoading,
    setSaveLoading,
    usedOds,
  } = useRefinedBiomarkers(user, fitzType, finalLabCalibration, 300, realOds);

  // Filter keys: exclude proprietary indices in main section
  const coreResultKeys = Object.keys(refined).filter(
    (label) => !["hbIndexCustom", "mi", "stpi"].includes(label) && refined[label] !== null
  );

  return (
    <div className="max-w-3xl mx-auto py-3">
      <div className="mb-4 p-3 rounded border bg-slate-50">
        <div className="text-lg font-semibold mb-1">
          Proprietary Formula Development
        </div>
        <div className="mb-2 text-sm text-gray-700">
          This tab documents and demonstrates proprietary biomarker estimation innovations, only visible to internal/restricted viewers.
        </div>
        <div>
          <label className="text-xs font-medium mr-2">
            Fitzpatrick Type:
          </label>
          <select
            value={fitzType}
            onChange={(e) => setFitzType(e.target.value)}
            className="border rounded px-2 py-1 text-xs"
          >
            {["I", "II", "III", "IV", "V", "VI"].map((ftz) => (
              <option key={ftz} value={ftz}>
                {ftz}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* --- Restore: Proprietary formula narratives --- */}
      <div className="space-y-5 mb-6">
        {formulaSections.map((section, i) => (
          <div key={i} className="border-l-4 border-blue-400 pl-3 bg-blue-50/70 py-2 rounded">
            <div className="font-semibold mb-1 text-blue-900">{section.title}</div>
            <div className="text-sm">{section.text}</div>
          </div>
        ))}
      </div>
      
      {/* Melanin calibration section - MI and Gain */}
      <div className="rounded border bg-yellow-100 p-3 text-xs mb-3">
        <b>Melanin Calibration Details</b>
        <div className="mt-1">
          <div>
            <span className="font-semibold">Melanin Index (MI):</span>{" "}
            <span>{refined?.mi ?? "--"}</span>
          </div>
          <div>
            <span className="font-semibold">Adaptive Gain:</span>{" "}
            <span>{calibrationProfile?.gain ?? "--"}</span>
          </div>
        </div>
      </div>
      
      {/* Display output for reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <div className="rounded bg-blue-50 border border-blue-200 p-3 mb-3 text-xs">
            <b>Calibration Profile</b>
            <br />
            {Object.entries(calibrationProfile ?? {}).map(([k, v]) => (
              <div key={k}>
                <b>{k}:</b> {JSON.stringify(v)}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="rounded border bg-green-50 p-3 text-xs mb-3">
            <b>Biomarker Results (Real Camera Data Only)</b>
            <div className="mt-1">
              {coreResultKeys.length === 0 && (
                <div className="text-gray-400">
                  No real camera data available. Please start a scan to see results.
                </div>
              )}
              {coreResultKeys.map((label) => (
                <div key={label}>
                  <span className="font-semibold">{label}:</span>{" "}
                  <span>{String(refined[label])}</span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Proprietary indices in a dedicated section */}
          <div className="rounded border bg-yellow-50 p-3 text-xs mb-3">
            <b>Proprietary Biomarker Indices</b>
            <div className="mt-1">
              <div>
                <span className="font-semibold">
                  HbIndex<sub>custom</sub>:
                </span>{" "}
                <span>{refined.hbIndexCustom ?? "--"}</span>
              </div>
              <div>
                <span className="font-semibold">MI:</span>{" "}
                <span>{refined.mi ?? "--"}</span>
              </div>
              <div>
                <span className="font-semibold">STPI:</span>{" "}
                <span>{refined.stpi ?? "--"}</span>
              </div>
            </div>
          </div>
          <div className="text-xs mt-2 text-gray-400">
            Results are only generated from real camera feed data. No synthetic values are used.
          </div>
        </div>
      </div>

      {/* ---- NEW SECTION: Proprietary Formulae (Validations/QA) ---- */}
      <div className="mt-6">
        <div className="text-lg font-semibold mb-1">Proprietary Formulae</div>
        <ValidationsQAModule />
      </div>
    </div>
  );
};

export default ProprietaryFormulaDevelopment;
