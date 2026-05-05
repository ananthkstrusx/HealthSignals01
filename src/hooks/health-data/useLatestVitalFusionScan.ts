/**
 * VitalFusion AI v2.0 - Latest Scan Hook
 * Fetches latest scan from the new clean-slate v2 schema
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface LatestVitalFusionScan {
  id: string;
  created_at: string;
  stabilized_vitals: {
    heart_rate?: number;
    systolic_bp?: number;
    diastolic_bp?: number;
    spo2?: number;
    respiratory_rate?: number;
    temperature?: number;
  } | null;
  raw_vitals: {
    heart_rate?: number;
    systolic_bp?: number;
    diastolic_bp?: number;
    spo2?: number;
    respiratory_rate?: number;
    temperature?: number;
  } | null;
  overall_quality_score: number | null;
}

export const useLatestVitalFusionScan = (userId?: string) => {
  const [latestScan, setLatestScan] = useState<LatestVitalFusionScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLatestScan = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        // Fetch from AcuVital schema
        const { data: scanData, error: scanError } = await supabase
          .from('acuvital_scans')
          .select('id, created_at, signal_quality_score, convergence_status')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (scanError) {
          console.error('Error fetching latest AcuVital scan:', scanError);
          setError(scanError.message);
          setLatestScan(null);
          return;
        }

        if (!scanData) {
          setLatestScan(null);
          setLoading(false);
          return;
        }

        // Fetch outputs for this scan
        const { data: outputsData } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, confidence_score, display_eligibility')
          .eq('scan_id', scanData.id)
          .eq('domain', 'vitals');

        // Build vitals from outputs
        const vitals: LatestVitalFusionScan['stabilized_vitals'] = {};
        
        if (outputsData) {
          for (const output of outputsData) {
            // Only include if display eligibility is 'numeric'
            if (output.display_eligibility === 'numeric' && output.value !== null) {
              switch (output.metric_type) {
                case 'heart_rate':
                  vitals.heart_rate = output.value;
                  break;
                case 'systolic_bp':
                  vitals.systolic_bp = output.value;
                  break;
                case 'diastolic_bp':
                  vitals.diastolic_bp = output.value;
                  break;
                case 'spo2':
                  vitals.spo2 = output.value;
                  break;
                case 'respiratory_rate':
                  vitals.respiratory_rate = output.value;
                  break;
                case 'temperature':
                  vitals.temperature = output.value;
                  break;
              }
            }
          }
        }

        setLatestScan({
          id: scanData.id,
          created_at: scanData.created_at,
          stabilized_vitals: vitals,
          raw_vitals: null, // v2 doesn't expose raw values
          overall_quality_score: scanData.signal_quality_score
        });
        setError(null);
      } catch (err: any) {
        console.error('Error fetching latest VitalFusion scan:', err);
        setError(err.message);
        setLatestScan(null);
      } finally {
        setLoading(false);
      }
    };

    fetchLatestScan();
  }, [userId]);

  // Helper to get vitals in a normalized format
  const getVitals = () => {
    if (!latestScan) return null;
    
    const stabilized = latestScan.stabilized_vitals;
    
    return {
      heart_rate: stabilized?.heart_rate ?? null,
      systolic_bp: stabilized?.systolic_bp ?? null,
      diastolic_bp: stabilized?.diastolic_bp ?? null,
      oxygen_saturation: stabilized?.spo2 ?? null,
      respiratory_rate: stabilized?.respiratory_rate ?? null,
      temperature: stabilized?.temperature ?? null,
      scan_date: latestScan.created_at,
      quality_score: latestScan.overall_quality_score
    };
  };

  return {
    latestScan,
    vitals: getVitals(),
    loading,
    error,
    hasData: !!latestScan
  };
};
