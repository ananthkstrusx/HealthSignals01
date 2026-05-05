
import React from "react";
import { BarChart } from "lucide-react";

const FITZ_TYPES = [
  { label: "I", desc: "Very fair" },
  { label: "II", desc: "Fair" },
  { label: "III", desc: "Medium" },
  { label: "IV", desc: "Olive/Brown" },
  { label: "V", desc: "Dark Brown" },
  { label: "VI", desc: "Deeply Pigmented" }
];

const CalibrationPanel: React.FC<{
  fitzType: string;
  setFitzType: (v: string) => void;
  mi: number;
  gain: number;
  status: string;
}> = ({ fitzType, setFitzType, mi, gain, status }) => (
  <div className="rounded-lg border bg-white shadow p-4 flex flex-col gap-3 w-full">
    <div className="flex items-center gap-2 font-semibold">
      <BarChart className="w-4 h-4 text-blue-400" />
      Skin Tone Calibration
    </div>
    <div className="flex flex-wrap gap-2 mb-2">
      {FITZ_TYPES.map((t) => (
        <button
          key={t.label}
          onClick={() => setFitzType(t.label)}
          className={`px-3 py-1 rounded border text-xs font-semibold ${
            fitzType === t.label
              ? "bg-blue-100 border-blue-400"
              : "bg-white border-gray-300"
          }`}
          type="button"
        >
          {t.label}
        </button>
      ))}
    </div>
    <div className="flex flex-col gap-1 text-sm">
      <span>Selected: <span className="font-medium">{fitzType}</span> <span className="text-xs text-gray-400">({FITZ_TYPES.find(t=>t.label===fitzType)?.desc})</span></span>
      <span>Melanin Index (MI): <span className="font-bold">{mi?.toFixed?.(3) ?? "--"}</span></span>
      <span>Adaptive Gain: <span className="font-bold">{gain?.toFixed?.(3) ?? "--"}</span></span>
      <span>Calibration Status: <span className="font-bold text-green-700">{status}</span></span>
    </div>
    <div className="text-xs text-gray-500">
      Use the selector to set skin tone for improved biomarker accuracy.
    </div>
  </div>
);

export default CalibrationPanel;
