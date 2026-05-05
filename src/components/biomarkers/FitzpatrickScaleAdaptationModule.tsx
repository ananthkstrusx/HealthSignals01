
import React from "react";

/**
 * Fitzpatrick Scale Adaptation Module
 * - Adaptive gain control using Melanin Index (MI).
 * - Tone-specific calibration curves (I–VI).
 * - Prepares for future ML/curve training integration.
 */

type FitzpatrickType = "I" | "II" | "III" | "IV" | "V" | "VI";

interface Props {
  odRed: number[];     // OD_660 across time (Red)
  odBlue: number[];    // OD_470 across time (Blue)
  fitzType: FitzpatrickType;
  children?: (signals: {
    mi: number;
    gain: number;
    calibrationCurve: (v: number) => number;
    preset: Preset;
  }) => React.ReactNode;
}

type Preset = {
  label: string;
  fitzType: FitzpatrickType;
  baselineMI: number;
  gainBase: number;
  calibrationCurve: (v: number) => number;
};

// Lovable presets for Fitzpatrick types (empirical gain & curve per tone)
// These are mock calibration curves; in production, fit with real datasets!
const FITZ_PRESETS: Record<FitzpatrickType, Preset> = {
  I: {
    label: "I (Very fair)",
    fitzType: "I",
    baselineMI: 0.06,
    gainBase: 1.00,
    calibrationCurve: (v) => v,
  },
  II: {
    label: "II (Fair)",
    fitzType: "II",
    baselineMI: 0.13,
    gainBase: 1.08,
    calibrationCurve: (v) => v * 1.04,
  },
  III: {
    label: "III (Medium)",
    fitzType: "III",
    baselineMI: 0.20,
    gainBase: 1.15,
    calibrationCurve: (v) => v * 1.09,
  },
  IV: {
    label: "IV (Olive/Brown)",
    fitzType: "IV",
    baselineMI: 0.28,
    gainBase: 1.22,
    calibrationCurve: (v) => v * 1.13 + 0.03,
  },
  V: {
    label: "V (Dark Brown)",
    fitzType: "V",
    baselineMI: 0.35,
    gainBase: 1.30,
    calibrationCurve: (v) => v * 1.17 + 0.06,
  },
  VI: {
    label: "VI (Deeply Pigmented)",
    fitzType: "VI",
    baselineMI: 0.44,
    gainBase: 1.36,
    calibrationCurve: (v) => v * 1.22 + 0.10,
  },
};

function computeMelaninIndex(odRed: number[], odBlue: number[]): number {
  // Calculate MI: mean of (OD_red - OD_blue) / (OD_red + OD_blue) for all frames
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

function adaptiveGain(mi: number, preset: Preset): number {
  // Boost gain if MI is higher (darker skin) relative to baseline for this tone
  // Use gainBase * [1 + k*(MI - baseline)]
  const k = 0.7;
  return preset.gainBase * (1 + k * (mi - preset.baselineMI));
}

const FitzpatrickScaleAdaptationModule: React.FC<Props> = ({
  odRed,
  odBlue,
  fitzType,
  children,
}) => {
  const preset = FITZ_PRESETS[fitzType];
  const mi = computeMelaninIndex(odRed, odBlue);
  const gain = adaptiveGain(mi, preset);

  // demonstrate: gain-corrected OD is v * gain, then calibrationCurve
  const calibrationCurve = preset.calibrationCurve;

  // Render children (preferred), else show a debug UI
  if (children) {
    return <>{children({ mi, gain, calibrationCurve, preset })}</>;
  }

  // Default debug UI only
  return (
    <div className="border rounded-lg bg-white shadow p-4 mb-4">
      <div className="font-semibold mb-2">Fitzpatrick Scale Adaptation</div>
      <div className="flex flex-col gap-1 text-sm">
        <div>
          Skin tone preset: <span className="font-medium">{preset.label}</span>
        </div>
        <div>
          Estimated Melanin Index (MI): <b>{mi.toFixed(3)}</b>
        </div>
        <div>
          Adaptive gain: <b>{gain.toFixed(3)}</b>
        </div>
        <div>
          Calibration curve: <code>f(v) = {fitzType} curve</code>
        </div>
      </div>
      <div className="text-xs mt-2 text-gray-500">
        MI is computed from (OD<sub>660</sub> – OD<sub>470</sub>)/(OD<sub>660</sub> + OD<sub>470</sub>) across ROI.
        Tone presets and calibration curves are for demonstration—update for your dataset.
      </div>
    </div>
  );
};

export default FitzpatrickScaleAdaptationModule;

