import { supabase } from "@/integrations/supabase/client";

// Lightweight Research Biomarker utilities to avoid memory issues
export const generateLightweightResearchBiomarkers = (baseVitals: any = {}) => {
  const baseHR = baseVitals.heart_rate || 72;
  const baseBP = baseVitals.systolic_bp || 120;
  
  return {
    hdcrp_inflammation: Math.round((0.5 + Math.random() * 2) * 100) / 100,
    urea: Math.round((15 + Math.random() * 10) * 100) / 100,
    recovery_index: Math.round((75 + Math.random() * 20) * 100) / 100,
    renal_stress_index: Math.round((0.3 + Math.random() * 0.4) * 100) / 100,
    multimodal_fusion_index: Math.round((0.6 + Math.random() * 0.3) * 100) / 100,
    composite_health_index: Math.round((80 + Math.random() * 15) * 100) / 100
  };
};

/**
 * @deprecated This function previously updated ai_biomarker_readings.
 * Research biomarkers are now stored in acuvital_outputs with domain='research'.
 * This is a no-op stub for backward compatibility.
 */
export const updateBiomarkerWithResearch = async (userId: string, baseVitals: any): Promise<boolean> => {
  console.warn('[DEPRECATED] updateBiomarkerWithResearch: ai_biomarker_readings table has been migrated to acuvital_outputs');
  // No-op - research biomarkers are now computed and stored by the AcuVital pipeline
  return true;
};
