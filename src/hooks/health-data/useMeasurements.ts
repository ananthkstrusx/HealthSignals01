
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { MeasurementEntry, TimeframeFilter } from './types';

export const useMeasurements = (timeframe?: TimeframeFilter) => {
  const { toast } = useToast();
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchMeasurements();
  }, [timeframe]);

  // Calculate BMI based on weight and height
  const calculateBMI = (weight: string, height: string): string => {
    if (!weight || !height) return '';
    
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);
    
    if (isNaN(weightNum) || isNaN(heightNum) || heightNum === 0) return '';
    
    // BMI = weight (kg) / (height (m))^2
    const heightInMeters = heightNum / 100; // Convert cm to m
    const bmi = weightNum / (heightInMeters * heightInMeters);
    
    return bmi.toFixed(1);
  };

  const fetchMeasurements = async () => {
    setIsLoading(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;
      
      let query = supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', user.user.id)
        .order('date', { ascending: false });
      
      if (timeframe && timeframe !== 'all') {
        // Add timeframe filter based on the selected timeframe
        const now = new Date();
        let startDate;
        
        if (timeframe === 'week') {
          startDate = new Date(now.setDate(now.getDate() - 7));
        } else if (timeframe === 'month') {
          startDate = new Date(now.setMonth(now.getMonth() - 1));
        } else if (timeframe === 'year') {
          startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        }
        
        if (startDate) {
          query = query.gte('date', startDate.toISOString());
        }
      }

      const { data, error } = await query;
      
      if (error) throw error;
      
      // Type cast the data to ensure proper types
      const typedData = (data || []).map(item => ({
        ...item,
        weight_change_unit: item.weight_change_unit as 'kg' | 'lb' | undefined
      }));
      
      setMeasurements(typedData);
    } catch (error: any) {
      console.error('Error fetching measurements:', error);
      toast({
        title: "Error",
        description: `Failed to fetch measurements: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addMeasurement = async (formData: Omit<MeasurementEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      setIsLoading(true);
      
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error("User not authenticated");
      }
      
      // Calculate BMI if weight and height are provided
      let bmi = formData.bmi;
      if (formData.weight && formData.height && !formData.bmi) {
        bmi = parseFloat(calculateBMI(formData.weight.toString(), formData.height.toString()));
      }
      
      const { error } = await supabase.from('body_measurements').insert({
        ...formData,
        bmi,
        user_id: user.user.id,
      });
      
      if (error) throw error;
      
      toast({
        title: "Success",
        description: "Measurements saved successfully",
      });
      
      fetchMeasurements(); // Refresh the list
      return true;
    } catch (error: any) {
      console.error('Error adding measurement:', error);
      toast({
        title: "Error",
        description: `Failed to save measurements: ${error.message}`,
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    measurements,
    isLoading,
    addMeasurement,
    calculateBMI
  };
};
