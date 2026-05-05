import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { NeuroPsychIndexReferenceRange } from "@/types/neuropsychIndexReference";

/**
 * Type guard to check if an object is a NeuroPsychIndexReferenceRange
 */
function isNeuroPsychIndexReferenceRange(obj: any): obj is NeuroPsychIndexReferenceRange {
  return (
    obj &&
    typeof obj === "object" &&
    typeof obj.id === "string" &&
    typeof obj.index_key === "string" &&
    typeof obj.index_label === "string" &&
    // Allow null/number for min/max etc.
    ("normal_min" in obj) &&
    ("normal_max" in obj) &&
    ("abnormal_threshold" in obj) &&
    (obj.evaluation_direction === ">" || obj.evaluation_direction === "<")
  );
}

/**
 * Fetch all neuropsych index reference ranges from Supabase.
 */
export function useNeuroPsychReferenceRanges() {
  // IMPORTANT: 'neuropsych_index_reference_ranges' is missing from strict supabase types,
  // so use 'as any' for table access and cast result type manually.
  return useQuery<NeuroPsychIndexReferenceRange[], Error>({
    queryKey: ["neuropsych-index-reference-ranges"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("neuropsych_index_reference_ranges" as any) // bypass strict typing
        .select("*");
      if (error) throw new Error(error.message);

      // Defensive: make sure data is a proper array of reference ranges
      if (!Array.isArray(data)) {
        return [];
      }

      // Cast array to unknown[] before runtime type checking
      const safe: NeuroPsychIndexReferenceRange[] = (data as unknown[]).filter(isNeuroPsychIndexReferenceRange);
      if (safe.length !== data.length) {
        console.warn("Filtered out some results that did not match NeuroPsychIndexReferenceRange", data);
      }
      return safe;
    },
    staleTime: 24 * 60 * 60 * 1000 // 1 day
  });
}

/**
 * Evaluate if a value is 'normal' or 'abnormal' given the reference range.
 * Returns an object: { status: "normal" | "abnormal", explanation: string }
 */
export function getNeuroPsychIndexStatus(
  value: number | null | undefined,
  ref: NeuroPsychIndexReferenceRange | undefined
) {
  if (typeof value !== "number" || !ref) return { status: "unknown", explanation: "No value or reference" };

  if (
    ref.normal_min !== null &&
    ref.normal_max !== null &&
    value >= ref.normal_min &&
    value <= ref.normal_max
  ) {
    return { status: "normal", explanation: `Within normal range (${ref.normal_min} – ${ref.normal_max}${ref.unit ? " " + ref.unit : ""})` };
  }

  if (ref.abnormal_threshold !== null) {
    if (ref.evaluation_direction === ">" && value > ref.abnormal_threshold) {
      return { status: "abnormal", explanation: `Above threshold (${ref.abnormal_threshold}${ref.unit ? " " + ref.unit : ""})` };
    }
    if (ref.evaluation_direction === "<" && value < ref.abnormal_threshold) {
      return { status: "abnormal", explanation: `Below threshold (${ref.abnormal_threshold}${ref.unit ? " " + ref.unit : ""})` };
    }
  }

  // Default to abnormal if it's outside normal range
  return { status: "abnormal", explanation: `Outside normal range (${ref.normal_min} – ${ref.normal_max}${ref.unit ? " " + ref.unit : ""})` };
}
