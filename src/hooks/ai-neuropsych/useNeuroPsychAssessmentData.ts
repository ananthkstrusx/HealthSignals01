
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { EEGData, ECGData, SpeechData, FacialData, NPRSWeights, RealTimeNeuroPsychInputs } from "./useNeuroPsychFormulae";

const syntheticDemoKey = "neuropsych_demo";

const generateSyntheticIndexInputs = (): RealTimeNeuroPsychInputs => {
  // EEG: 4 electrodes, random power; ECG: random HRV, etc.
  const eeg: EEGData = {
    theta: [Math.random() * 8 + 10, Math.random() * 7 + 12, Math.random() * 6 + 9, Math.random() * 6 + 8],
    alpha: [Math.random() * 14 + 18, Math.random() * 12 + 12, Math.random() * 8 + 17, Math.random() * 7 + 14],
    beta:  [Math.random() * 16 + 20, Math.random() * 15 + 14, Math.random() * 13 + 18, Math.random() * 8 + 19],
  };
  const ecg: ECGData = {
    lf: Math.random() * 800 + 700,
    hf: Math.random() * 400 + 400,
    sdnn: Math.random() * 40 + 70
  };
  const speech: SpeechData = {
    negativeWords: Math.floor(Math.random() * 7 + 2),
    totalWords: Math.floor(Math.random() * 60 + 50),
    speechRate: Math.random() * 35 + 80
  };
  const facial: FacialData = {
    deltaFau: [Math.random() * 0.12 + 0.05, Math.random() * 0.09 + 0.09, Math.random() * 0.08 + 0.1],
    baselineFau: [Math.random() * 0.6 + 0.4, Math.random() * 0.7 + 0.5, Math.random() * 0.8 + 0.3]
  };
  const weights: NPRSWeights = {
    w1: 1, w2: 1, w3: 1, w4: 1
  };
  return { eeg, ecg, speech, facial, weights };
};

export function useNeuroPsychAssessmentData() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [inputs, setInputs] = useState<RealTimeNeuroPsychInputs | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch synthetic demo assessment from Supabase (or generate if not exists)
  const fetchOrCreateDemo = useCallback(async () => {
    if (!user) {
      setInputs(null);
      setError("User is not authenticated.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      let { data, error: fetchError } = await supabase
        .from("ai_biomarker_readings")
        .select("biomarkers")
        .eq("user_id", user.id)
        .eq("scan_type", syntheticDemoKey)
        .order("created_at", { ascending: false })
        .maybeSingle();

      if (fetchError) {
        setError("Supabase fetch error: " + fetchError.message);
        console.error("Error fetching demo neuropsych data:", fetchError);
        setLoading(false);
        return;
      }
      if (data && data.biomarkers) {
        let parsed: RealTimeNeuroPsychInputs | null = null;
        try {
          if (typeof data.biomarkers === "object" && data.biomarkers !== null && !Array.isArray(data.biomarkers)) {
            // Safe type conversion with validation
            const biomarkerData = data.biomarkers as unknown;
            if (isValidNeuroPsychInputs(biomarkerData)) {
              parsed = biomarkerData as RealTimeNeuroPsychInputs;
            }
          }
        } catch (e) {
          parsed = null;
        }
        if (parsed) {
          setInputs(parsed);
          setLoading(false);
          return;
        }
      }

      // Not found or failed to parse: generate synthetic, save in Supabase for this user
      const synthetic = generateSyntheticIndexInputs();
      const { error: insertErr } = await supabase
        .from("ai_biomarker_readings")
        .insert({
          user_id: user.id,
          scan_type: syntheticDemoKey,
          biomarkers: synthetic as any
        });

      if (insertErr) {
        setError("Supabase insert error: " + insertErr.message);
        toast({
          title: "Could not store neuropsych demo data.",
          description: insertErr.message,
          variant: "destructive"
        });
        console.error("Supabase insert error:", insertErr);
        setInputs(synthetic); // Still return generated, even if not persisted for demo
      } else {
        setInputs(synthetic);
        console.log("Synthetic demo neuropsych data persisted to Supabase.");
      }
      setLoading(false);
    } catch (unknownError) {
      setError("Unexpected error: " + (unknownError as Error).message);
      console.error("Unexpected error in fetchOrCreateDemo:", unknownError);
      setLoading(false);
    }
  }, [user, toast]);

  // Type guard function to validate the structure
  const isValidNeuroPsychInputs = (data: unknown): data is RealTimeNeuroPsychInputs => {
    if (!data || typeof data !== 'object') return false;
    const obj = data as any;
    return (
      obj.eeg && 
      obj.ecg && 
      obj.speech && 
      obj.facial && 
      obj.weights &&
      Array.isArray(obj.eeg.theta) &&
      Array.isArray(obj.eeg.alpha) &&
      Array.isArray(obj.eeg.beta) &&
      typeof obj.ecg.lf === 'number' &&
      typeof obj.ecg.hf === 'number' &&
      typeof obj.ecg.sdnn === 'number'
    );
  };

  useEffect(() => {
    if (!inputs && user) {
      fetchOrCreateDemo();
    }
    // eslint-disable-next-line
  }, [user]);

  return { inputs, loading, error, refetch: fetchOrCreateDemo };
}
