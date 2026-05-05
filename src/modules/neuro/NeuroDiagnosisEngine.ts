
/**
 * NeuroDiagnosisEngine: Interface for multi-modal neuropsychiatric diagnosis.
 * Wraps call to Supabase edge function "neuro-diagnosis-engine".
 * Consumes features from NeuroDataProcessor, returns AI diagnostic results, confidence, interventions, and XAI report.
 */

export interface DiagnosisRequestInput {
  features: {
    eegFeatures?: object;
    hrvFeatures?: object;
    speechSentiment?: object;
    microExpressions?: object;
    biomarkers?: object;
  };
  patientMeta?: {
    id?: string;
    age?: number;
    sex?: string;
    [key: string]: any;
  };
}

export interface DiagnosisResult {
  meta: {
    engine: string;
    models: string[];
    reportGeneratedAt: string;
  };
  patientMeta: any;
  diagnostics: Array<{
    disorder: string;
    confidence: number; // [0,1]
    detected: boolean;
    explain: string;
    xaiFactors: Array<{ feature: string; value: any; weight: number; }>;
    interventions: string[];
  }>;
  xaiReport: {
    summary: string;
    evidenceTable: Array<{
      disorder: string;
      explain: string;
      confidence: number;
      mainFactors: Array<{ feature: string; value: any; weight: number }>;
    }>;
    recommendations: string[];
  };
}

/**
 * Calls the backend engine to process diagnosis and explanations.
 */
export async function callNeuroDiagnosisEngine(input: DiagnosisRequestInput): Promise<DiagnosisResult> {
  // Use Supabase Edge Functions (call via /functions/v1/neuro-diagnosis-engine)
  const url = `https://zoqyxfvwyxeufqeiltad.functions.supabase.co/neuro-diagnosis-engine`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Add authentication headers if needed
    },
    body: JSON.stringify(input)
  });
  if (!response.ok) {
    throw new Error("Diagnosis engine error: " + response.statusText);
  }
  return response.json();
}
