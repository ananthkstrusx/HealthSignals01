
export interface FieldAvailability {
  id: string;
  name: string;
  available: boolean;
  required: boolean;
  lastDate?: string;
  value?: string | number;
  unit?: string;
  source?: string;
}

export interface CVDDataHookResult {
  data: any[];
  isLoading: boolean;
  error: null;
}

export interface CKDDataHookResult {
  data: any[];
  isLoading: boolean;
  error: null;
}
