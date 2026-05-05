
import React from 'react';

type CalibrationVector = { 
  age: number, 
  bmi: number, 
  skinTone: string, 
  baselineHR: number,
  lightingLux?: number 
};

const propIndices = [
  { label: "Hemoglobin (Enhanced)", key: "hemoglobin", unit: "g/dL" },
  { label: "HbA1c (Fine-tuned)", key: "hbA1c", unit: "%" },
  { label: "Melanin Index (MI)", key: "mi", unit: "" },
  { label: "STPI (BP Fusion Index)", key: "stpi", unit: "" },
  { label: "Cholesterol Proxy (Blue Reflectance)", key: "totalChol", unit: "mg/dL" },
  { label: "Glucose (Derived)", key: "glucose", unit: "mg/dL" },
  { label: "Lighting Quality Score", key: "lightingQualityScore", unit: "%" },
  { label: "Calibration Vector", key: "calibrationVector", unit: "" }
];

interface ProprietaryBiomarkerTableProps {
  refinedResults: Record<string, any>;
  calibrationVector: CalibrationVector;
}

const ProprietaryBiomarkerTable: React.FC<ProprietaryBiomarkerTableProps> = ({ 
  refinedResults, 
  calibrationVector 
}) => (
  <div className="mt-4">
    <div className="text-blue-900 font-bold mb-2 text-center">
      Enhanced Proprietary Biomarker Estimates
    </div>
    <div className="text-xs text-center text-gray-600 mb-2">
      Formula v2.1 with Lighting Compensation & HbA1c Fine-tuning
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-xs border rounded shadow bg-yellow-50">
        <thead>
          <tr>
            {propIndices.map((col) => (
              <th key={col.key} className="px-2 py-1 border-b text-left min-w-0 break-words">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {propIndices.map(col => (
              <td key={col.key} className="px-2 py-1 text-center min-w-0 break-words">
                {col.key === "calibrationVector"
                  ? <span className="text-xs text-slate-500 break-all">
                      {JSON.stringify({
                        ...calibrationVector,
                        lightingLux: calibrationVector.lightingLux || 300
                      })}
                    </span>
                  : col.key === "lightingQualityScore"
                    ? <span className={`font-medium ${
                        (refinedResults[col.key] || 0) >= 90 ? 'text-green-600' :
                        (refinedResults[col.key] || 0) >= 70 ? 'text-blue-600' :
                        (refinedResults[col.key] || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {refinedResults && refinedResults[col.key] !== undefined
                          ? String(refinedResults[col.key])
                          : "--"}
                      </span>
                    : refinedResults && refinedResults[col.key] !== undefined
                      ? <span className={col.key === "hbA1c" ? "font-medium text-purple-700" : ""}>
                          {String(refinedResults[col.key])}
                        </span>
                      : "--"}
                {col.unit && col.key !== "calibrationVector" ? ` ${col.unit}` : ""}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
    <div className="text-xs text-gray-500 mt-2 text-center">
      HbA1c values now include +12% correction factor and lighting compensation for improved accuracy
    </div>
  </div>
);

export default ProprietaryBiomarkerTable;
