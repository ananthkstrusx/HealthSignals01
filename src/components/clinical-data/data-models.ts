
export type DataSource = 'patient' | 'provider' | 'insurance' | 'ehr' | 'wearable' | 'fhir';

export interface Encounter {
  id: string;
  date: string;
  provider: string;
  type: string;
  location: string;
  reason: string;
  summary: string;
  source: DataSource;
}

export interface EncounterHistoryItem {
  id: string;
  encounter_id: string;
  provider_name: string;
  encounter_type: string;
  encounter_date: string;
  location: string | null;
  reason: string;
  summary: string | null;
  changed_at: string;
  change_type: string;
  source: DataSource;
}

export interface ClinicalNote {
  id: string;
  title: string;
  content: string;
  date: string; // ISO format date string
  author: string;
  category: string;
  encounterDetails: { id: string } | null;
  source: DataSource;
}

export interface ClinicalNoteHistoryItem {
  id: string;
  note_id: string;
  title: string;
  content: string;
  note_date: string;
  author: string;
  category: string;
  changed_at: string;
  change_type: string;
  source: DataSource;
}
