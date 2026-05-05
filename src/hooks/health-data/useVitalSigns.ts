
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useThresholdChecker } from '@/hooks/useThresholdChecker';
import type { VitalSignEntry, VitalSigns, TimeframeFilter, ManualVitalSignsInput, VitalSignSourceType } from './types';

interface AddVitalSignsOptions {
  sourceType?: VitalSignSourceType;
  recordedBy?: string;
  recorderName?: string;
  deviceType?: string;
  notes?: string;
  customDate?: Date;
}

export const useVitalSigns = (timeframe: TimeframeFilter = 'all') => {
  const [vitalSigns, setVitalSigns] = useState<VitalSignEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [userFullName, setUserFullName] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const { checkThresholds } = useThresholdChecker();

  // Fetch user's full name from profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', user.id)
        .single();
      if (data) {
        const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ');
        if (fullName) setUserFullName(fullName);
      }
    };
    fetchProfile();
  }, [user]);

  const getTimeframeDate = (timeframe: TimeframeFilter): string | null => {
    if (timeframe === 'all') return null;
    const now = new Date();
    switch (timeframe) {
      case 'week':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      case 'month':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      case 'year':
        return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString();
      default:
        return null;
    }
  };

  const fetchVitalSigns = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      let query = supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      const timeframeDate = getTimeframeDate(timeframe);
      if (timeframeDate) {
        query = query.gte('date', timeframeDate);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      // Cast source_type to proper type
      const typedData = (data || []).map(item => ({
        ...item,
        source_type: item.source_type as VitalSignSourceType | undefined
      }));
      setVitalSigns(typedData);
    } catch (error: any) {
      console.error('Error fetching vital signs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load vital signs data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const addVitalSigns = async (data: VitalSigns, options?: AddVitalSignsOptions): Promise<boolean> => {
    if (!user) return false;

    try {
      const dateToUse = options?.customDate ? options.customDate.toISOString() : new Date().toISOString();
      
      const vitalSignsData = {
        user_id: user.id,
        date: dateToUse,
        heart_rate: data.heartRate ? parseFloat(data.heartRate) : null,
        blood_pressure_systolic: data.bloodPressureSystolic ? parseFloat(data.bloodPressureSystolic) : null,
        blood_pressure_diastolic: data.bloodPressureDiastolic ? parseFloat(data.bloodPressureDiastolic) : null,
        respiratory_rate: data.respiratoryRate ? parseFloat(data.respiratoryRate) : null,
        oxygen_saturation: data.oxygenSaturation ? parseFloat(data.oxygenSaturation) : null,
        temperature: data.temperature ? parseFloat(data.temperature) : null,
        pulse_rhythm: data.pulseRhythm || null,
        source_type: options?.sourceType || 'self_test',
        recorded_by: options?.recordedBy || user.id,
        recorder_name: options?.recorderName || userFullName || null,
        device_type: options?.deviceType || null,
        notes: options?.notes || null,
      };

      const { error } = await supabase
        .from('vital_signs')
        .insert([vitalSignsData]);

      if (error) throw error;

      // Check thresholds for each parameter
      const thresholdChecks = [
        { param: 'heart_rate', value: vitalSignsData.heart_rate },
        { param: 'blood_pressure_systolic', value: vitalSignsData.blood_pressure_systolic },
        { param: 'blood_pressure_diastolic', value: vitalSignsData.blood_pressure_diastolic },
        { param: 'respiratory_rate', value: vitalSignsData.respiratory_rate },
        { param: 'oxygen_saturation', value: vitalSignsData.oxygen_saturation },
        { param: 'temperature', value: vitalSignsData.temperature }
      ];

      for (const check of thresholdChecks) {
        if (check.value !== null) {
          await checkThresholds(user.id, check.param, 'vital_signs', check.value);
        }
      }

      toast({
        title: 'Success',
        description: 'Vital signs recorded successfully',
      });

      // Dispatch event for AcuVital panels to auto-refresh
      window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', { 
        detail: { source: 'vital_signs' } 
      }));

      await fetchVitalSigns();
      return true;
    } catch (error: any) {
      console.error('Error adding vital signs:', error);
      toast({
        title: 'Error',
        description: 'Failed to record vital signs',
        variant: 'destructive'
      });
      return false;
    }
  };

  const addManualVitalSigns = async (data: ManualVitalSignsInput): Promise<boolean> => {
    if (!user) return false;

    try {
      // Combine date and time
      const [hours, minutes] = data.readingTime.split(':').map(Number);
      const readingDateTime = new Date(data.readingDate);
      readingDateTime.setHours(hours, minutes, 0, 0);

      const vitalSignsData: VitalSigns = {
        bloodPressureSystolic: data.bloodPressureSystolic,
        bloodPressureDiastolic: data.bloodPressureDiastolic,
        heartRate: data.heartRate,
        oxygenSaturation: data.oxygenSaturation,
        respiratoryRate: '',
        temperature: '',
        pulseRhythm: ''
      };

      return await addVitalSigns(vitalSignsData, {
        sourceType: data.sourceType,
        recordedBy: user.id,
        recorderName: userFullName || undefined,
        deviceType: data.deviceType,
        notes: data.notes,
        customDate: readingDateTime
      });
    } catch (error: any) {
      console.error('Error adding manual vital signs:', error);
      toast({
        title: 'Error',
        description: 'Failed to record vital signs',
        variant: 'destructive'
      });
      return false;
    }
  };

  useEffect(() => {
    fetchVitalSigns();
  }, [user, timeframe]);

  return {
    vitalSigns,
    loading,
    addVitalSigns,
    addManualVitalSigns,
    refetch: fetchVitalSigns
  };
};
