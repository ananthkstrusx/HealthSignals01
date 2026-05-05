
import React from "react";

const BAR_COLORS: Record<string, string> = {
  "Pulse": "bg-red-500",
  "SpO₂": "bg-blue-500",
  "Respiration": "bg-green-500",
  "Systolic BP": "bg-orange-500",
  "Diastolic BP": "bg-violet-500",
  "Hemoglobin": "bg-pink-500",
  "HbA1c": "bg-indigo-500",
  "Glucose": "bg-teal-500",
  "Cholesterol": "bg-yellow-500",
  "Bilirubin": "bg-amber-500",
};

interface Card {
  label: string;
  value: number;
  unit: string;
  confidence: number;
  model?: string;
  category?: string;
}

const BiomarkerCards: React.FC<{ biomarkers: Card[] }> = ({ biomarkers }) => (
  <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
    {biomarkers.map((b) => (
      <div key={b.label} className="rounded-lg border bg-white shadow-sm hover:shadow-md transition-shadow p-4 min-h-[140px] flex flex-col justify-between overflow-hidden">
        <div className="space-y-2 flex-1">
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-gray-800 text-sm leading-normal break-words">{b.label}</span>
            {b.category && (
              <span className="text-xs text-gray-500 uppercase tracking-wide break-words">{b.category}</span>
            )}
          </div>
          
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-1 flex-wrap">
              <span className="font-mono text-xl font-bold text-gray-900 break-all">{b.value}</span>
              <span className="text-sm text-gray-600 font-medium break-words">{b.unit}</span>
            </div>
            {b.model && (
              <span className="text-xs text-purple-600 bg-purple-50 px-2 py-1 rounded-full inline-block break-words">
                {b.model}
              </span>
            )}
          </div>
        </div>
        
        <div className="mt-3 space-y-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 bg-gray-200 h-2 rounded-full overflow-hidden">
              <div
                className={`absolute left-0 top-0 h-2 rounded-full transition-all duration-300 ${BAR_COLORS[b.label] || "bg-gray-400"}`}
                style={{ width: `${Math.max(10, Math.min(100, b.confidence))}%` }}
              />
            </div>
            <span className="text-xs font-medium text-gray-700 min-w-[40px] text-right whitespace-nowrap">
              {b.confidence}%
            </span>
          </div>
          <div className="text-xs text-gray-500 text-center">
            Confidence
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default BiomarkerCards;
