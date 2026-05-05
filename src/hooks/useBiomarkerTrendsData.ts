
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface BiomarkerTrendData {
  date: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  oxygen_saturation?: number;
  respiration_rate?: number;
  hemoglobin?: number;
  hba1c?: number;
  total_cholesterol?: number;
  blood_glucose?: number;
  bilirubin?: number;
  hydration?: number;
  temperature?: number;
  hrv?: number;
  cardiac_risk?: number;
  cardiovascular_risk?: number;
  diabetes_risk?: number;
  metabolic_risk?: number;
  overall_health_risk?: number;
  confidence_score?: number;
}

export const useBiomarkerTrendsData = (readings?: any[]) => {
  const { user } = useAuth();
  const [trendsData, setTrendsData] = useState<BiomarkerTrendData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTrendsData = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        // Fetch from acuvital_scans with joined outputs (migrated from ai_biomarker_readings)
        const { data: scans, error: scansError } = await supabase
          .from('acuvital_scans')
          .select('id, scan_timestamp, signal_quality_score')
          .eq('user_id', user.id)
          .order('scan_timestamp', { ascending: true })
          .limit(30);

        if (scansError) {
          console.error('Error fetching trends data:', scansError);
          return;
        }

        if (!scans?.length) {
          setTrendsData([]);
          return;
        }

        // Fetch outputs for these scans
        const scanIds = scans.map(s => s.id);
        const { data: outputs, error: outputsError } = await supabase
          .from('acuvital_outputs')
          .select('scan_id, metric_type, value, confidence_score, domain')
          .in('scan_id', scanIds)
          .eq('is_suppressed', false);

        if (outputsError) {
          console.error('Error fetching outputs:', outputsError);
          return;
        }

        // Group outputs by scan_id
        const outputsByScan = (outputs || []).reduce((acc, o) => {
          if (!acc[o.scan_id]) acc[o.scan_id] = [];
          acc[o.scan_id].push(o);
          return acc;
        }, {} as Record<string, typeof outputs>);

        // Map to trend data format
        const formattedData = scans.map(scan => {
          const scanOutputs = outputsByScan[scan.id] || [];
          const getMetric = (type: string) => {
            const output = scanOutputs.find(o => o.metric_type === type);
            return output?.value ?? undefined;
          };

          return {
            date: new Date(scan.scan_timestamp).toISOString().split('T')[0],
            heart_rate: getMetric('heart_rate'),
            blood_pressure_systolic: getMetric('systolic_bp') || getMetric('blood_pressure_systolic'),
            blood_pressure_diastolic: getMetric('diastolic_bp') || getMetric('blood_pressure_diastolic'),
            oxygen_saturation: getMetric('spo2') || getMetric('oxygen_saturation'),
            respiration_rate: getMetric('respiratory_rate') || getMetric('respiration_rate'),
            temperature: getMetric('temperature'),
            hrv: getMetric('hrv'),
            hemoglobin: getMetric('hemoglobin'),
            hba1c: getMetric('hba1c'),
            total_cholesterol: getMetric('cholesterol') || getMetric('total_cholesterol'),
            blood_glucose: getMetric('glucose') || getMetric('blood_glucose'),
            bilirubin: getMetric('bilirubin'),
            hydration: getMetric('hydration'),
            confidence_score: scan.signal_quality_score ? scan.signal_quality_score * 100 : undefined,
          };
        });

        setTrendsData(formattedData);
      } catch (error) {
        console.error('Error in fetchTrendsData:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTrendsData();
  }, [user?.id]);

  return {
    trendsData,
    isLoading
  };
};
