
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { persistBiomarkerResultsToSupabase } from '@/components/biomarkers/forecura/utils/supabasePersistence';
import { persistScanResultsToSupabase } from '@/components/biomarkers/forecura/utils/supabaseBiomarkerPersistence';

interface BiomarkerReading {
  id: string;
  user_id: string;
  scan_date: string;
  vitals: Record<string, any>;
  biomarkers: Record<string, any>;
  confidence_score?: number;
}

export const useBiomarkerData = () => {
  const [latestReading, setLatestReading] = useState<BiomarkerReading | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [wellnessScore, setWellnessScore] = useState(0);
  const [vitals, setVitals] = useState({});
  const [biomarkers, setBiomarkers] = useState({});

  const generateSampleData = useCallback(async () => {
    setIsLoading(true);
    // Simulate data generation
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(false);
  }, []);

  const addReading = useCallback(async (readingData: any) => {
    try {
      console.log('💾 Adding reading (persist to Supabase):', readingData);
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      if (!userId) {
        console.error('❌ Cannot save reading: no authenticated user', userErr);
        return false;
      }

      let result: { data: any; error: any };

      if (readingData?.vitals && readingData?.biomarkers) {
        const payload = {
          vitals: readingData.vitals || {},
          biomarkers: readingData.biomarkers || {},
          researchBiomarkers: readingData.research_biomarkers || readingData.researchBiomarkers || {},
          riskScores: readingData.risk_scores || readingData.riskScores || {},
          odValues: readingData.od_values || readingData.odValues || null,
          confidenceScore: readingData.confidence_score ?? readingData.confidenceScore ?? 95,
          scanDate: readingData.scan_date || new Date().toISOString(),
          scanDuration: readingData.scan_duration ?? readingData.scanDuration ?? 60,
        };
        result = await persistScanResultsToSupabase(userId, payload);
      } else {
        result = await persistBiomarkerResultsToSupabase(userId, readingData);
      }

      if (result.error) {
        console.error('❌ Failed to persist reading:', result.error);
        return false;
      }

      console.log('✅ Reading persisted:', result.data);
      // Notify listeners (Past Data panel) to refresh
      setTimeout(() => {
        window.dispatchEvent(new Event('biomarker-data-updated'));
      }, 300);
      return true;
    } catch (e) {
      console.error('❌ addReading unexpected error:', e);
      return false;
    }
  }, []);

  const refetchData = useCallback(() => {
    console.log('Refetching biomarker data');
  }, []);

  return {
    latestReading,
    isLoading,
    generateSampleData,
    wellnessScore,
    vitals,
    biomarkers,
    refetchData,
    addReading
  };
};
