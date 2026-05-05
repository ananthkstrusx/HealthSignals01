
import React, { useState, useEffect } from "react";
import { LabCalibration, useLabCalibration } from "./hooks/useLabCalibration";
import { useToast } from "@/components/ui/use-toast";
import FitzpatrickSelector from "@/components/biomarkers/FitzpatrickSelector";
import FitzpatrickScaleAdaptationModule from "@/components/biomarkers/FitzpatrickScaleAdaptationModule";

// Core Fitzpatrick presets
const FITZ_PRESETS = {
  I: {
    label: "I (Very fair)", baselineMI: 0.06, gainBase: 1.00, calibrationCurveName: "identity"
  },
  II: {
    label: "II (Fair)", baselineMI: 0.13, gainBase: 1.08, calibrationCurveName: "linear_1.04"
  },
  III: {
    label: "III (Medium)", baselineMI: 0.20, gainBase: 1.15, calibrationCurveName: "linear_1.09"
  },
  IV: {
    label: "IV (Olive/Brown)", baselineMI: 0.28, gainBase: 1.22, calibrationCurveName: "curve_IV"
  },
  V: {
    label: "V (Dark Brown)", baselineMI: 0.35, gainBase: 1.30, calibrationCurveName: "curve_V"
  },
  VI: {
    label: "VI (Deeply Pigmented)", baselineMI: 0.44, gainBase: 1.36, calibrationCurveName: "curve_VI"
  },
};

function computeMelaninIndex(odRed: number[], odBlue: number[]): number {
  let miArr: number[] = [];
  for (let i = 0; i < Math.min(odRed.length, odBlue.length); i++) {
    const r = odRed[i];
    const b = odBlue[i];
    if (r + b > 0.01) {
      miArr.push((r - b) / (r + b));
    }
  }
  if (!miArr.length) return 0;
  return miArr.reduce((a, v) => a + v, 0) / miArr.length;
}
function adaptiveGain(mi: number, preset: any): number {
  const k = 0.7;
  return preset.gainBase * (1 + k * (mi - preset.baselineMI));
}

const CALIBRATION_FIELDS = [
  // Physical characteristics
  { key: "height", label: "Height (cm)", min: 100, max: 250, step: 0.1, placeholder: "e.g., 170", category: "physical" },
  { key: "weight", label: "Weight (kg)", min: 20, max: 300, step: 0.1, placeholder: "e.g., 70", category: "physical" },
  { key: "age", label: "Age (years)", min: 1, max: 120, step: 1, placeholder: "e.g., 35", category: "physical" },
  
  // Lab values
  { key: "hemoglobin", label: "Hemoglobin (g/dL)", min: 8, max: 20, step: 0.1, placeholder: "e.g., 14.0", category: "lab" },
  { key: "hbA1c", label: "HbA1c (%)", min: 3, max: 15, step: 0.1, placeholder: "e.g., 6.3", category: "lab" },
  { key: "total_cholesterol", label: "Total Cholesterol (mg/dL)", min: 80, max: 400, step: 1, placeholder: "e.g., 180", category: "lab" },
  { key: "glucose", label: "Glucose (mg/dL)", min: 40, max: 400, step: 1, placeholder: "e.g., 90", category: "lab" },
  { key: "bilirubin", label: "Bilirubin (mg/dL)", min: 0, max: 25, step: 0.1, placeholder: "e.g., 1.2", category: "lab" },
  
  // Vitals
  { key: "pulse", label: "Pulse (bpm)", min: 30, max: 200, step: 1, placeholder: "e.g., 75", category: "vitals" },
  { key: "spo2", label: "SpO₂ (%)", min: 70, max: 100, step: 0.1, placeholder: "e.g., 97", category: "vitals" },
  { key: "systolic_bp", label: "Systolic BP (mmHg)", min: 60, max: 240, step: 1, placeholder: "e.g., 120", category: "vitals" },
  { key: "diastolic_bp", label: "Diastolic BP (mmHg)", min: 30, max: 160, step: 1, placeholder: "e.g., 80", category: "vitals" },
  { key: "hrv", label: "Heart Rate Variability (ms)", min: 10, max: 300, step: 1, placeholder: "e.g., 55", category: "vitals" },
  { key: "respiration_rate", label: "Respiration Rate (rpm)", min: 5, max: 50, step: 1, placeholder: "e.g., 16", category: "vitals" },
];

const LabCalibrationPanel: React.FC = () => {
  const [labCalibration, setLabCalibration, { loading, error }] = useLabCalibration();
  // Use calibration fields matching the LabCalibration type
  const [local, setLocal] = useState<LabCalibration>({});
  const [fitzType, setFitzType] = useState<string>(labCalibration?.fitzType || "III");
  const [calculatedBMI, setCalculatedBMI] = useState<number | null>(null);
  const { toast } = useToast();

  // Example signals for MI/gain/curve demonstration (never saved as user data!)
  const exampleRed: number[] = Array(60).fill(0.22 + Math.random() * 0.04);
  const exampleBlue: number[] = Array(60).fill(0.04 + Math.random() * 0.01);

  const preset = FITZ_PRESETS[fitzType as keyof typeof FITZ_PRESETS] || FITZ_PRESETS["III"];
  const mi = computeMelaninIndex(exampleRed, exampleBlue);
  const gain = adaptiveGain(mi, preset);
  const curveName = preset.calibrationCurveName;

  useEffect(() => {
    setLocal(labCalibration ?? {});
    setFitzType(labCalibration?.fitzType || "III");
  }, [labCalibration]);

  // Calculate BMI when height and weight change - Fixed type checking
  useEffect(() => {
    const heightValue = typeof local.height === 'number' ? local.height : (typeof local.height === 'string' ? parseFloat(local.height) : null);
    const weightValue = typeof local.weight === 'number' ? local.weight : (typeof local.weight === 'string' ? parseFloat(local.weight) : null);
    
    if (heightValue && weightValue && !isNaN(heightValue) && !isNaN(weightValue) && heightValue > 0) {
      const heightInMeters = heightValue / 100;
      const bmi = weightValue / (heightInMeters * heightInMeters);
      setCalculatedBMI(Math.round(bmi * 10) / 10);
    } else {
      setCalculatedBMI(null);
    }
  }, [local.height, local.weight]);

  // For number values: field is number or undefined. This fixes type problems.
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLocal((l) => ({
      ...l,
      [name]: value !== "" ? Number(value) : undefined,
    }));
  };

  const handleFitzTypeChange = (selected: string) => {
    setFitzType(selected);
    // Save immediately: include MI/gain/curve for NEW type, and preserve local state.
    setLabCalibration({
      ...local,
      fitzType: selected,
      fitz_mi: mi,
      fitz_gain: gain,
      fitz_curve: curveName,
    });
    toast({
      title: "Skin Tone Updated",
      description: `Fitzpatrick skin tone set to ${selected}`,
      variant: "default",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const values: LabCalibration = {};
    // Fill up numeric fields
    CALIBRATION_FIELDS.forEach(f => {
      const v = local[f.key as keyof LabCalibration];
      if (v !== undefined && v !== "" && !isNaN(Number(v))) {
        values[f.key as keyof LabCalibration] = Number(v);
      }
    });
    // Always set skin/adaptation values as shown in the demo box
    values.fitzType = fitzType;
    values.fitz_mi = mi;
    values.fitz_gain = gain;
    values.fitz_curve = curveName;
    await setLabCalibration(values);
    toast({
      title: "Calibration Saved",
      description: "Your calibration values and skin tone (with adaptation) have been saved.",
      variant: "default",
    });
  };

  const physicalFields = CALIBRATION_FIELDS.filter(f => f.category === "physical");
  const labFields = CALIBRATION_FIELDS.filter(f => f.category === "lab");
  const vitalsFields = CALIBRATION_FIELDS.filter(f => f.category === "vitals");

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { category: "Underweight", color: "text-blue-600" };
    if (bmi < 25) return { category: "Normal", color: "text-green-600" };
    if (bmi < 30) return { category: "Overweight", color: "text-yellow-600" };
    return { category: "Obese", color: "text-red-600" };
  };

  return (
    <form className="rounded border bg-white p-4 mb-4 max-w-4xl" onSubmit={handleSubmit}>
      <div className="font-semibold mb-2 text-blue-900">
        Calibration & Skin Tone
      </div>
      <div className="text-xs text-gray-600 mb-4">
        Enter your physical characteristics, lab values, and skin tone to calibrate the ML model.<br />
        <b>Set your skin tone</b> below to calibrate for pigmentation effects.
      </div>
      {error && (
        <div className="text-red-600 text-xs mb-2">{error}</div>
      )}

      <FitzpatrickSelector value={fitzType} onChange={handleFitzTypeChange} />

      {/* Show MI/gain/curve for this Fitzpatrick type */}
      <div className="mb-4 rounded bg-slate-50 border p-2 text-xs text-gray-700 w-fit">
        <span>Melanin Index (MI): <b>{mi.toFixed(3)}</b></span><br />
        <span>Adaptive Gain: <b>{gain.toFixed(3)}</b></span><br />
        <span>Curve: <b>{curveName}</b></span>
      </div>

      <FitzpatrickScaleAdaptationModule
        odRed={exampleRed}
        odBlue={exampleBlue}
        fitzType={fitzType as any}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-4">
        {/* Physical Characteristics */}
        <div>
          <h3 className="font-medium text-gray-800 mb-3">Physical Characteristics</h3>
          <div className="flex flex-col gap-2">
            {physicalFields.map((field) => (
              <label key={field.key} className="flex flex-col text-sm">
                {field.label}
                <input
                  type="number"
                  name={field.key}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={
                    local[field.key as keyof LabCalibration] !== undefined
                      ? local[field.key as keyof LabCalibration] ?? ""
                      : ""
                  }
                  onChange={handleChange}
                  disabled={loading}
                  className="border px-2 py-1 rounded mt-1 w-full"
                  placeholder={field.placeholder}
                  inputMode="decimal"
                />
              </label>
            ))}
            
            {/* BMI Display */}
            {calculatedBMI && (
              <div className="mt-2 p-2 bg-gray-50 rounded border">
                <div className="text-sm font-medium">Calculated BMI</div>
                <div className="text-lg font-bold">{calculatedBMI}</div>
                <div className={`text-xs ${getBMICategory(calculatedBMI).color}`}>
                  {getBMICategory(calculatedBMI).category}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Lab Values */}
        <div>
          <h3 className="font-medium text-gray-800 mb-3">Lab Values</h3>
          <div className="flex flex-col gap-2">
            {labFields.map((field) => (
              <label key={field.key} className="flex flex-col text-sm">
                {field.label}
                <input
                  type="number"
                  name={field.key}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={
                    local[field.key as keyof LabCalibration] !== undefined
                      ? local[field.key as keyof LabCalibration] ?? ""
                      : ""
                  }
                  onChange={handleChange}
                  disabled={loading}
                  className="border px-2 py-1 rounded mt-1 w-full"
                  placeholder={field.placeholder}
                  inputMode="decimal"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Vitals */}
        <div>
          <h3 className="font-medium text-gray-800 mb-3">Vital Signs</h3>
          <div className="flex flex-col gap-2">
            {vitalsFields.map((field) => (
              <label key={field.key} className="flex flex-col text-sm">
                {field.label}
                <input
                  type="number"
                  name={field.key}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={
                    local[field.key as keyof LabCalibration] !== undefined
                      ? local[field.key as keyof LabCalibration] ?? ""
                      : ""
                  }
                  onChange={handleChange}
                  disabled={loading}
                  className="border px-2 py-1 rounded mt-1 w-full"
                  placeholder={field.placeholder}
                  inputMode="decimal"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="px-4 py-2 rounded bg-blue-500 text-white text-sm font-semibold"
        disabled={loading}
      >
        {loading ? "Saving..." : "Apply Calibration"}
      </button>
      {loading && (
        <div className="mt-1 text-xs text-gray-400">Updating cloud settings...</div>
      )}
    </form>
  );
};

export default LabCalibrationPanel;
