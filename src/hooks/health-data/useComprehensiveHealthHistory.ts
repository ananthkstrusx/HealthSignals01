import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { TimeframeFilter } from './types';

export interface HealthHistoryEntry {
  id: string;
  date: string;
  type: 'vitals' | 'measurements' | 'bloodwork' | 'symptoms' | 'provider' | 'consultation' | 'alert';
  data: any;
  created_at: string;
}

export const useComprehensiveHealthHistory = (timeframe: TimeframeFilter, targetUserId?: string) => {
  const { user } = useAuth();
  const effectiveUserId = targetUserId || user?.id;
  const [entries, setEntries] = useState<HealthHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const getDateFilter = () => {
    const now = new Date();
    switch (timeframe) {
      case 'week':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      case 'month':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      case 'year':
        return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
      default:
        return '1900-01-01';
    }
  };

  const fetchAllData = async () => {
    if (!effectiveUserId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const dateFilter = getDateFilter();
    const allEntries: HealthHistoryEntry[] = [];

    try {
      // Fetch vital signs
      const { data: vitals } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', effectiveUserId)
        .gte('date', dateFilter)
        .order('date', { ascending: false });

      if (vitals) {
        vitals.forEach(vital => {
          allEntries.push({
            id: vital.id,
            date: vital.date,
            type: 'vitals',
            data: vital,
            created_at: vital.created_at
          });
        });
      }

      // Fetch measurements
      const { data: measurements } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', effectiveUserId)
        .gte('date', dateFilter)
        .order('date', { ascending: false });

      if (measurements) {
        measurements.forEach(measurement => {
          allEntries.push({
            id: measurement.id,
            date: measurement.date,
            type: 'measurements',
            data: measurement,
            created_at: measurement.created_at
          });
        });
      }

      // Fetch blood work
      const { data: bloodWork } = await supabase
        .from('blood_work')
        .select('*')
        .eq('user_id', effectiveUserId)
        .gte('date', dateFilter)
        .order('date', { ascending: false });

      if (bloodWork) {
        bloodWork.forEach(blood => {
          allEntries.push({
            id: blood.id,
            date: blood.date,
            type: 'bloodwork',
            data: blood,
            created_at: blood.created_at
          });
        });
      }

      // Fetch symptom assessments
      const { data: symptoms } = await supabase
        .from('symptom_assessments_prescreening')
        .select('*')
        .eq('user_id', effectiveUserId)
        .gte('assessment_date', dateFilter)
        .order('assessment_date', { ascending: false });

      if (symptoms) {
        symptoms.forEach(symptom => {
          allEntries.push({
            id: symptom.id,
            date: symptom.assessment_date,
            type: 'symptoms',
            data: symptom,
            created_at: symptom.created_at
          });
        });
      }

      // Fetch health updates/alerts (includes resolved alerts)
      const { data: healthUpdates } = await supabase
        .from('senior_health_updates')
        .select('*')
        .eq('senior_id', effectiveUserId)
        .gte('created_at', dateFilter)
        .order('created_at', { ascending: false });

      if (healthUpdates) {
        healthUpdates.forEach(update => {
          allEntries.push({
            id: update.id,
            date: update.created_at,
            type: 'alert',
            data: update,
            created_at: update.created_at
          });
        });
      }

      // Sort all entries by date (most recent first)
      allEntries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setEntries(allEntries);
    } catch (error) {
      console.error('Error fetching comprehensive health history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [effectiveUserId, timeframe]);

  return {
    entries,
    loading,
    refreshData: fetchAllData
  };
};
