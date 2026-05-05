
import React from "react";

const FITZ_TYPES = [
  { label: "I (Very fair)", value: "I" },
  { label: "II (Fair)", value: "II" },
  { label: "III (Medium)", value: "III" },
  { label: "IV (Olive/Brown)", value: "IV" },
  { label: "V (Dark Brown)", value: "V" },
  { label: "VI (Deeply Pigmented)", value: "VI" }
];

interface FitzpatrickSelectorProps {
  value: string;
  onChange: (v: string) => void;
}

const FitzpatrickSelector: React.FC<FitzpatrickSelectorProps> = ({ value, onChange }) => (
  <div className="mb-4 flex flex-col gap-1 max-w-full">
    <label className="font-medium text-sm mb-1">Fitzpatrick Skin Type:</label>
    <div className="flex flex-wrap gap-2 w-full">
      {FITZ_TYPES.map((type) => (
        <button
          key={type.value}
          className={`px-3 py-1 rounded border text-xs whitespace-nowrap ${value === type.value ? "bg-blue-100 border-blue-400 font-semibold" : "bg-white border-gray-300"} transition`}
          style={{ minWidth: 80, maxWidth: 160 }}
          onClick={() => onChange(type.value)}
          type="button"
        >
          {type.label}
        </button>
      ))}
    </div>
    <div className="text-xs text-gray-500 overflow-x-hidden truncate w-full">
      Used for accuracy adjustment and interpretation.
    </div>
  </div>
);

export default FitzpatrickSelector;
