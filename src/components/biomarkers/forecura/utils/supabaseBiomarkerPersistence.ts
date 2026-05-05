
/**
 * @deprecated This module is deprecated. 
 * ai_biomarker_readings table has been migrated to acuvital_scans + acuvital_outputs.
 * New scans should use the AcuVital pipeline directly.
 * This file is kept for backward compatibility but should not be used for new code.
 */

import { supabase } from "@/integrations/supabase/client";
import { applyTemporalSmoothing } from "@/utils/temporalBiomarkerSmoothing";
import { applyPCLCorrections, buildPCLContext } from "@/services/forecura/pclIntegration";
import { 
  consistencyGateService, 
  reinforceConfidence,
  type ScanConditions,
  type ConsistencyGateResult
} from "@/services/vitalfusion/consistencyGating";

/**
 * @deprecated Use AcuVital pipeline instead. This function is a no-op stub.
 */
export async function persistScanResultsToSupabase(
  userId: string,
  scanResults: {
    vitals: any;
    biomarkers: any;
    researchBiomarkers?: any;
    riskScores: any;
    odValues: any;
    confidenceScore: number;
    scanDate: string;
    scanDuration: number;
    scanConditions?: Partial<ScanConditions>;
  },
  userProfile?: {
    fitzpatrick_type?: number;
    bmi?: number;
    ethnicity?: string;
    age?: number;
  }
): Promise<{ data: any; error: any; consistencyResult?: ConsistencyGateResult }> {
  console.warn('[DEPRECATED] persistScanResultsToSupabase: ai_biomarker_readings table has been migrated. Use AcuVital pipeline.');
  
  // Return stub response - scans should go through AcuVital pipeline
  return { 
    data: null, 
    error: { 
      message: 'DEPRECATED: Use AcuVital pipeline for scan persistence. ai_biomarker_readings table has been migrated to acuvital_scans + acuvital_outputs.' 
    } 
  };
}
