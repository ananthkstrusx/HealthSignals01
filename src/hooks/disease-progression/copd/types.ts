
export interface COPDDataAvailabilityResult {
  mandatoryFields: FieldAvailability[];
  optionalFields: FieldAvailability[];
  isLoading: boolean;
  error: string | null;
}

export interface FieldAvailability {
  id: string;
  name: string;
  required: boolean;
  available: boolean;
  value?: any;
  unit?: string;
  source?: string;
  lastDate?: string;
}
