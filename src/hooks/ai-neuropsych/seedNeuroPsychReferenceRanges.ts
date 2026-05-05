
import { supabase } from "@/integrations/supabase/client";
import { NeuroPsychIndexReferenceRange } from "@/types/neuropsychIndexReference";

/**
 * Seed initial reference ranges for neuropsych indices.
 * Only seeds if the table is empty!
 */
export async function seedNeuroPsychReferenceRanges() {
  // 1. Check if the table already has data
  const { data: existing, error: fetchError } = await supabase
    .from("neuropsych_index_reference_ranges")
    .select("id")
    .limit(1);

  if (fetchError) {
    throw new Error("Unable to check if neuropsych index reference ranges exist: " + fetchError.message);
  }
  if (existing && existing.length > 0) {
    // Already seeded
    return { seeded: false, msg: "Table already contains records." };
  }

  // 2. Define initial seed data
  const seedData: Omit<NeuroPsychIndexReferenceRange, "id" | "created_at" | "updated_at">[] = [
    {
      index_key: "CLI",
      index_label: "Cognitive Load Index",
      normal_min: 1.0,
      normal_max: 2.5,
      abnormal_threshold: 2.5,
      evaluation_direction: ">",
      reference_model: "EEG Spectral - Adult Healthy, n=120",
      unit: "",
    },
    {
      index_key: "ESI",
      index_label: "Emotional State Index",
      normal_min: 0.5,
      normal_max: 1.5,
      abnormal_threshold: 1.5,
      evaluation_direction: ">",
      reference_model: "HRV Norms - Adult, n=110",
      unit: "",
    },
    {
      index_key: "SSI",
      index_label: "Speech Sentiment Index",
      normal_min: 0.1,
      normal_max: 0.25,
      abnormal_threshold: 0.25,
      evaluation_direction: ">",
      reference_model: "Speech NLP Analysis - Control, n=100",
      unit: "",
    },
    {
      index_key: "FMI",
      index_label: "Facial Micro-Expression Index",
      normal_min: 0.2,
      normal_max: 1.0,
      abnormal_threshold: 1.0,
      evaluation_direction: ">",
      reference_model: "Facial Action Unit Norms",
      unit: "",
    },
    {
      index_key: "NPRS",
      index_label: "Neuropsychiatric Risk Score",
      normal_min: 10,
      normal_max: 30,
      abnormal_threshold: 30,
      evaluation_direction: ">",
      reference_model: "Composite Risk Model, N=150",
      unit: "",
    }
  ];

  // 3. Insert records
  const { error: insertError } = await supabase
    .from("neuropsych_index_reference_ranges")
    .insert(seedData);

  if (insertError) {
    throw new Error("Failed to seed neuropsych index reference ranges: " + insertError.message);
  }
  return { seeded: true, msg: "Reference ranges seeded successfully." };
}

