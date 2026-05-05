
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Calibration shape — expand with all calibration parameters
export type LabCalibration = {
  // Physical characteristics
  height?: number;
  weight?: number;
  age?: number;
  // Lab values
  hemoglobin?: number;
  hbA1c?: number;
  total_cholesterol?: number;
  glucose?: number;
  bilirubin?: number;
  // Vitals
  pulse?: number;
  spo2?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  hrv?: number;
  respiration_rate?: number;
  // Fitzpatrick data
  fitzType?: string;
  fitz_mi?: number;
  fitz_gain?: number;
  fitz_curve?: string;
  // Fix: Allow string keys matching allowed calibration fields to be set dynamically
  [key: string]: number | string | undefined;
};

export function useLabCalibration(): [
  LabCalibration,
  (values: LabCalibration) => Promise<void>,
  { loading: boolean; error: string | null }
] {
  const { user } = useAuth();
  const [labCalibration, setLabCalibrationState] = useState<LabCalibration>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [rowId, setRowId] = useState<string | null>(null);

  // Get Fitzpatrick value from any compatible key in data
  function extractFitzType(data: any): string | undefined {
    // Change to use data.fitztype (lowercase) as priority
    if (typeof data.fitztype === "string") return data.fitztype;
    if (typeof data.fitzType === "string") return data.fitzType;
    return undefined;
  }
  function extractNumber(data: any, key: string): number | undefined {
    if (typeof data[key] === "number") return data[key];
    if (
      data[key] !== null &&
      data[key] !== undefined &&
      !isNaN(Number(data[key]))
    )
      return Number(data[key]);
    return undefined;
  }

  useEffect(() => {
    if (!user) {
      setLabCalibrationState({});
      setLoading(false);
      setRowId(null);
      return;
    }
    setLoading(true);
    (async () => {
      const { data, error } = await supabase
        .from("lab_calibration")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        setError("Failed to load calibration data: " + error.message);
        setLabCalibrationState({});
        setRowId(null);
        setLoading(false);
      } else if (data) {
        setLabCalibrationState({
          // Physical characteristics
          height: extractNumber(data, "height"),
          weight: extractNumber(data, "weight"),
          age: extractNumber(data, "age"),
          // Lab values
          hemoglobin: extractNumber(data, "hemoglobin"),
          hbA1c: extractNumber(data, "hba1c"),
          total_cholesterol: extractNumber(data, "total_cholesterol"),
          glucose: extractNumber(data, "glucose"),
          bilirubin: extractNumber(data, "bilirubin"),
          // Vitals
          pulse: extractNumber(data, "pulse"),
          spo2: extractNumber(data, "spo2"),
          systolic_bp: extractNumber(data, "systolic_bp"),
          diastolic_bp: extractNumber(data, "diastolic_bp"),
          hrv: extractNumber(data, "hrv"),
          respiration_rate: extractNumber(data, "respiration_rate"),
          // Use extractFitzType to pick up fitztype (lowercase)
          fitzType: extractFitzType(data),
          fitz_mi: extractNumber(data, "fitz_mi"),
          fitz_gain: extractNumber(data, "fitz_gain"),
          fitz_curve:
            typeof data.fitz_curve === "string"
              ? data.fitz_curve
              : undefined,
        });
        setRowId(data.id);
        setLoading(false);
      } else {
        setLabCalibrationState({});
        setRowId(null);
        setLoading(false);
      }
    })();
  }, [user]);

  const setLabCalibration = useCallback(
    async (values: LabCalibration) => {
      setLoading(true);
      setError(null);
      if (!user) {
        setError("User not authenticated");
        setLoading(false);
        return;
      }

      let newValues: any = {
        // Physical characteristics - now properly mapped to DB columns
        height: values.height ?? null,
        weight: values.weight ?? null,
        age: values.age ?? null,
        // Lab values
        hemoglobin: values.hemoglobin ?? null,
        hba1c: values.hbA1c ?? null,
        total_cholesterol: values.total_cholesterol ?? null,
        glucose: values.glucose ?? null,
        bilirubin: values.bilirubin ?? null,
        // Vitals
        pulse: values.pulse ?? null,
        spo2: values.spo2 ?? null,
        systolic_bp: values.systolic_bp ?? null,
        diastolic_bp: values.diastolic_bp ?? null,
        hrv: values.hrv ?? null,
        respiration_rate: values.respiration_rate ?? null,
        user_id: user.id,
        // Save as "fitztype" (lowercase) to match DB schema!
        fitztype: values.fitzType ?? null,
        fitz_mi: values.fitz_mi ?? null,
        fitz_gain: values.fitz_gain ?? null,
        fitz_curve: values.fitz_curve ?? null,
      };

      try {
        if (rowId) {
          const { error: updateError } = await supabase
            .from("lab_calibration")
            .update(newValues)
            .eq("id", rowId);

          if (updateError) {
            setError(
              "Failed to update calibration: " + updateError.message
            );
            console.error("Supabase update error:", updateError);
            setLoading(false);
            return;
          }
        } else {
          const { data, error: insertError } = await supabase
            .from("lab_calibration")
            .insert([newValues])
            .select()
            .single();
          if (insertError) {
            setError(
              "Failed to insert calibration: " + insertError.message
            );
            console.error("Supabase insert error:", insertError);
            setLoading(false);
            return;
          }
          setRowId(data.id);
        }
        setLabCalibrationState({
          // Physical characteristics
          height: typeof newValues.height === "number" ? newValues.height : undefined,
          weight: typeof newValues.weight === "number" ? newValues.weight : undefined,
          age: typeof newValues.age === "number" ? newValues.age : undefined,
          // Lab values
          hemoglobin: typeof newValues.hemoglobin === "number" ? newValues.hemoglobin : undefined,
          hbA1c: typeof newValues.hba1c === "number" ? newValues.hba1c : undefined,
          total_cholesterol: typeof newValues.total_cholesterol === "number" ? newValues.total_cholesterol : undefined,
          glucose: typeof newValues.glucose === "number" ? newValues.glucose : undefined,
          bilirubin: typeof newValues.bilirubin === "number" ? newValues.bilirubin : undefined,
          // Vitals
          pulse: typeof newValues.pulse === "number" ? newValues.pulse : undefined,
          spo2: typeof newValues.spo2 === "number" ? newValues.spo2 : undefined,
          systolic_bp: typeof newValues.systolic_bp === "number" ? newValues.systolic_bp : undefined,
          diastolic_bp: typeof newValues.diastolic_bp === "number" ? newValues.diastolic_bp : undefined,
          hrv: typeof newValues.hrv === "number" ? newValues.hrv : undefined,
          respiration_rate: typeof newValues.respiration_rate === "number" ? newValues.respiration_rate : undefined,
          // Fitzpatrick data
          fitzType: typeof newValues.fitztype === "string" ? newValues.fitztype : undefined,
          fitz_mi: typeof newValues.fitz_mi === "number" ? newValues.fitz_mi : undefined,
          fitz_gain: typeof newValues.fitz_gain === "number" ? newValues.fitz_gain : undefined,
          fitz_curve: typeof newValues.fitz_curve === "string" ? newValues.fitz_curve : undefined,
        });
        setLoading(false);
        if (window && typeof window.dispatchEvent === "function") {
          window.dispatchEvent(
            new CustomEvent("labCalibrationSaved", {
              detail: { success: true },
            })
          );
        }
        console.log("Calibration saved successfully", newValues);
      } catch (err: any) {
        setError("Failed to save calibration: " + (err?.message || String(err)));
        console.error("Unexpected error saving calibration", err);
        setLoading(false);
      }
    },
    [user, rowId]
  );

  return [labCalibration, setLabCalibration, { loading, error }];
}
