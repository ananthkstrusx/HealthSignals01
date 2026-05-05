
export interface NeuroPsychIndexReferenceRange {
  id: string;
  index_key: string; // "CLI", "ESI", "SSI", "FMI", "NPRS"
  index_label: string;
  normal_min: number | null;
  normal_max: number | null;
  abnormal_threshold: number | null;
  evaluation_direction: ">" | "<";
  reference_model?: string | null;
  unit?: string | null;
  created_at?: string;
  updated_at?: string;
}
