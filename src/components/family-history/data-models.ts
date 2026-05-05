
export interface FamilyHistoryEntry {
  id: string;
  user_id: string;
  relationship: string;
  condition: string;
  status?: string;
  age_of_onset?: number;
  age_of_end?: number;
  notes?: string;
  member_id?: string;
  condition_id?: string;
  condition_name?: string;
  diagnosis_date?: string;
  has_condition?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type ConditionStatus = "Active" | "Resolved" | "Unknown";

export const familyRelationshipOptions = [
  { value: "father", label: "Father" },
  { value: "mother", label: "Mother" },
  { value: "brother", label: "Brother" },
  { value: "sister", label: "Sister" },
  { value: "son", label: "Son" },
  { value: "daughter", label: "Daughter" },
  { value: "grandfather", label: "Grandfather" },
  { value: "grandmother", label: "Grandmother" },
  { value: "uncle", label: "Uncle" },
  { value: "aunt", label: "Aunt" },
  { value: "cousin", label: "Cousin" },
  { value: "other", label: "Other" }
];

export const statusOptions = [
  { value: "active", label: "Active" },
  { value: "resolved", label: "Resolved" },
  { value: "unknown", label: "Unknown" }
];
