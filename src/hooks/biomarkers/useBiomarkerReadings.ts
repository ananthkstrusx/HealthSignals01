
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { fetchLatestReading, fetchHistoricalReadings } from '@/utils/acuvitalDataAdapter';
import { convertSupabaseDataToBiomarkerReading } from './utils';
import { useSampleDataGenerator } from './useSampleDataGenerator';
import { useWellnessCalculator } from './useWellnessCalculator';
import { useBiomarkerFineTuning } from '../useBiomarkerFineTuning';
import type { BiomarkerReading } from './types';
import { secureLog } from '@/utils/secureLogger';

export const useBiomarkerReadings = (userId?: string) => {
  const [latestReading, setLatestReading] = useState<BiomarkerReading | null>(null);
  const [historicalReadings, setHistoricalReadings] = useState<BiomarkerReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { generateSampleData: generateData } = useSampleDataGenerator(userId);
  const { wellnessScore } = useWellnessCalculator(latestReading);
  
  // Initialize fine-tuning with user's baseline values
  const { 
    isFineTuning, 
    isFineTuned, 
    processWithFineTuning,
    initializeFineTuning,
    fineTuningStatus 
  } = useBiomarkerFineTuning({
    autoInitialize: false // Temporarily disable auto-initialization
  });

  const fetchLatest = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      // Fetch from acuvital tables (migrated from ai_biomarker_readings)
      const reading = await fetchLatestReading(userId);
      
      if (reading) {
        // Transform to BiomarkerReading format
        const convertedData: BiomarkerReading = {
          id: reading.id,
          user_id: reading.user_id,
          scan_date: reading.scan_date,
          scan_type: reading.scan_type,
          scan_duration: reading.scan_duration,
          vitals: {
            heart_rate: reading.vitals.heart_rate ?? undefined,
            systolic_bp: reading.vitals.systolic_bp ?? undefined,
            diastolic_bp: reading.vitals.diastolic_bp ?? undefined,
            oxygen_saturation: reading.vitals.oxygen_saturation ?? undefined,
            respiration_rate: reading.vitals.respiration_rate ?? undefined,
            hrv: reading.vitals.hrv ?? undefined,
            temperature: reading.vitals.temperature ?? undefined,
          },
          biomarkers: {
            hemoglobin: reading.biomarkers.hemoglobin ?? undefined,
            hbA1c: reading.biomarkers.hba1c ?? undefined,
            blood_glucose: reading.biomarkers.blood_glucose ?? undefined,
            total_cholesterol: reading.biomarkers.total_cholesterol ?? undefined,
            bilirubin: reading.biomarkers.bilirubin ?? undefined,
          },
          risk_scores: {
            cardiovascular: reading.risk_scores.cardiovascular_risk ?? undefined,
            diabetes: reading.risk_scores.diabetes_risk ?? undefined,
            overall: reading.risk_scores.overall_health_risk ?? undefined,
            cardiac_risk: reading.risk_scores.cardiac_risk ?? undefined,
            metabolic_risk: reading.risk_scores.metabolic_risk ?? undefined,
          },
          confidence_score: reading.confidence_score,
          od_values: reading.od_values,
          notes: reading.notes,
        };
        setLatestReading(convertedData);
      } else {
        setLatestReading(null);
      }
    } catch (error) {
      secureLog.error('Error fetching latest reading:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const fetchHistorical = useCallback(async () => {
    if (!userId) return;

    try {
      const readings = await fetchHistoricalReadings(userId, 10);
      
      const convertedData: BiomarkerReading[] = readings.map(reading => ({
        id: reading.id,
        user_id: reading.user_id,
        scan_date: reading.scan_date,
        scan_type: reading.scan_type,
        scan_duration: reading.scan_duration,
        vitals: {
          heart_rate: reading.vitals.heart_rate ?? undefined,
          systolic_bp: reading.vitals.systolic_bp ?? undefined,
          diastolic_bp: reading.vitals.diastolic_bp ?? undefined,
          oxygen_saturation: reading.vitals.oxygen_saturation ?? undefined,
          respiration_rate: reading.vitals.respiration_rate ?? undefined,
          hrv: reading.vitals.hrv ?? undefined,
          temperature: reading.vitals.temperature ?? undefined,
        },
        biomarkers: {
          hemoglobin: reading.biomarkers.hemoglobin ?? undefined,
          hbA1c: reading.biomarkers.hba1c ?? undefined,
          blood_glucose: reading.biomarkers.blood_glucose ?? undefined,
          total_cholesterol: reading.biomarkers.total_cholesterol ?? undefined,
          bilirubin: reading.biomarkers.bilirubin ?? undefined,
        },
        risk_scores: {
          cardiovascular: reading.risk_scores.cardiovascular_risk ?? undefined,
          diabetes: reading.risk_scores.diabetes_risk ?? undefined,
          overall: reading.risk_scores.overall_health_risk ?? undefined,
          cardiac_risk: reading.risk_scores.cardiac_risk ?? undefined,
          metabolic_risk: reading.risk_scores.metabolic_risk ?? undefined,
        },
        confidence_score: reading.confidence_score,
        od_values: reading.od_values,
        notes: reading.notes,
      }));
      
      setHistoricalReadings(convertedData);
    } catch (error) {
      secureLog.error('Error fetching historical readings:', error);
    }
  }, [userId]);

  const addReading = useCallback(async (readingData: any) => {
    if (!userId) {
      secureLog.error('User ID is required to add reading');
      return false;
    }

    try {
      secureLog.log('Saving scan results via AcuVital pipeline');
      
      // Note: New scans should go through the AcuVital pipeline (useAcuVitalPipeline hook)
      // This function is kept for backward compatibility but logs a warning
      console.warn('[DEPRECATED] addReading: Use AcuVital pipeline for new scans');
      
      // Refresh data after external save
      await fetchLatest();
      await fetchHistorical();
      
      // Notify other panels to refresh
      setTimeout(() => {
        window.dispatchEvent(new Event('biomarker-data-updated'));
      }, 300);

      return true;
    } catch (error) {
      secureLog.error('Error in addReading:', error);
      return false;
    }
  }, [userId, fetchLatest, fetchHistorical]);

  const generateSampleData = useCallback(async () => {
    const newReading = await generateData();
    if (newReading) {
      setLatestReading(newReading);
    }
    await fetchLatest();
    await fetchHistorical();
  }, [generateData, fetchLatest, fetchHistorical]);

  const refetchData = useCallback(() => {
    fetchLatest();
    fetchHistorical();
  }, [fetchLatest, fetchHistorical]);

  useEffect(() => {
    fetchLatest();
    fetchHistorical();
  }, [fetchLatest, fetchHistorical]);

  const vitals = latestReading?.vitals || {};
  const biomarkers = latestReading?.biomarkers || {};

  return {
    latestReading,
    historicalReadings,
    isLoading,
    generateSampleData,
    wellnessScore,
    vitals,
    biomarkers,
    refetchData,
    addReading,
    // Fine-tuning capabilities
    isFineTuning,
    isFineTuned,
    processWithFineTuning,
    initializeFineTuning,
    fineTuningStatus
  };
};
