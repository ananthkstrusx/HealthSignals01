import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';

export interface OccupationEnvironmentEntry {
  id: string;
  user_id: string;
  occupation_title?: string;
  industry?: string;
  work_hours?: 'Full-time' | 'Part-time';
  shift_type?: string;
  stress_level?: 'High' | 'Moderate' | 'Low' | 'Psychological Stress';
  environmental_conditions?: string[];
  occupational_risk_factors?: string[];
  exposure_types?: string[];
  work_environment_description?: string;
  air_quality_index?: number;
  entry_date: string;
  start_date?: string;
  end_date?: string;
  is_current: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface StructuredData {
  occupation_title?: string;
  industry?: string;
  work_hours?: string;
  shift_type?: string;
  stress_level?: string;
  environmental_conditions?: string[];
  occupational_risk_factors?: string[];
  exposure_types?: string[];
  air_quality_index?: number;
}

export const useOccupationEnvironment = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entries, setEntries] = useState<OccupationEnvironmentEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEntries = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('social_history')
        .select('*')
        .eq('user_id', user.id)
        .eq('category', 'lifestyle')
        .in('subcategory', ['physical_activity'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedEntries = data.map(entry => {
        const structuredData = entry.structured_data as StructuredData;
        return {
          id: entry.id,
          user_id: entry.user_id,
          occupation_title: structuredData?.occupation_title,
          industry: structuredData?.industry,
          work_hours: structuredData?.work_hours as 'Full-time' | 'Part-time',
          shift_type: structuredData?.shift_type,
          stress_level: structuredData?.stress_level as 'High' | 'Moderate' | 'Low' | 'Psychological Stress',
          environmental_conditions: structuredData?.environmental_conditions || [],
          occupational_risk_factors: structuredData?.occupational_risk_factors || [],
          exposure_types: structuredData?.exposure_types || [],
          work_environment_description: entry.details,
          air_quality_index: structuredData?.air_quality_index,
          entry_date: entry.created_at.split('T')[0],
          start_date: entry.started_on,
          end_date: entry.ended_on,
          is_current: entry.status === 'Current',
          notes: entry.notes,
          created_at: entry.created_at,
          updated_at: entry.updated_at
        };
      });

      setEntries(formattedEntries);
    } catch (error) {
      console.error('Error fetching occupation environment entries:', error);
      toast({
        title: 'Error',
        description: 'Failed to load occupation and environment data',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addEntry = async (entryData: Omit<OccupationEnvironmentEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return false;

    try {
      const structuredData = {
        occupation_title: entryData.occupation_title,
        industry: entryData.industry,
        work_hours: entryData.work_hours,
        shift_type: entryData.shift_type,
        stress_level: entryData.stress_level,
        environmental_conditions: entryData.environmental_conditions,
        occupational_risk_factors: entryData.occupational_risk_factors,
        exposure_types: entryData.exposure_types,
        air_quality_index: entryData.air_quality_index
      };

      const { error } = await supabase
        .from('social_history')
        .insert({
          user_id: user.id,
          category: 'lifestyle' as const,
          subcategory: 'physical_activity' as const,
          status: entryData.is_current ? 'Current' : 'Former',
          details: entryData.work_environment_description,
          notes: entryData.notes,
          started_on: entryData.start_date,
          ended_on: entryData.end_date,
          structured_data: structuredData
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Occupation and environment entry added successfully'
      });

      await fetchEntries();
      return true;
    } catch (error) {
      console.error('Error adding occupation environment entry:', error);
      toast({
        title: 'Error',
        description: 'Failed to add occupation and environment entry',
        variant: 'destructive'
      });
      return false;
    }
  };

  const updateEntry = async (id: string, entryData: Partial<OccupationEnvironmentEntry>) => {
    if (!user) return false;

    try {
      const structuredData = {
        occupation_title: entryData.occupation_title,
        industry: entryData.industry,
        work_hours: entryData.work_hours,
        shift_type: entryData.shift_type,
        stress_level: entryData.stress_level,
        environmental_conditions: entryData.environmental_conditions,
        occupational_risk_factors: entryData.occupational_risk_factors,
        exposure_types: entryData.exposure_types,
        air_quality_index: entryData.air_quality_index
      };

      const { error } = await supabase
        .from('social_history')
        .update({
          subcategory: 'physical_activity' as const,
          status: entryData.is_current ? 'Current' : 'Former',
          details: entryData.work_environment_description,
          notes: entryData.notes,
          started_on: entryData.start_date,
          ended_on: entryData.end_date,
          structured_data: structuredData
        })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Occupation and environment entry updated successfully'
      });

      await fetchEntries();
      return true;
    } catch (error) {
      console.error('Error updating occupation environment entry:', error);
      toast({
        title: 'Error',
        description: 'Failed to update occupation and environment entry',
        variant: 'destructive'
      });
      return false;
    }
  };

  const deleteEntry = async (id: string) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('social_history')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Occupation and environment entry deleted successfully'
      });

      await fetchEntries();
      return true;
    } catch (error) {
      console.error('Error deleting occupation environment entry:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete occupation and environment entry',
        variant: 'destructive'
      });
      return false;
    }
  };

  const addSampleData = async () => {
    if (!user) return false;

    try {
      const sampleEntries = [
        {
          user_id: user.id,
          category: 'lifestyle' as const,
          subcategory: 'physical_activity' as const,
          status: 'Current',
          details: 'Modern office environment with open workspace design. Good ventilation and natural lighting.',
          notes: 'Ergonomic workstation setup with adjustable desk and chair.',
          started_on: '2022-01-15',
          ended_on: null,
          structured_data: {
            occupation_title: 'Software Engineer',
            industry: 'Technology',
            work_hours: 'Full-time',
            shift_type: 'Day shift',
            stress_level: 'Moderate',
            environmental_conditions: ['Good Air Quality', 'Ergonomic Issues', 'Computer Work'],
            occupational_risk_factors: ['Prolonged Sitting', 'Computer Work'],
            exposure_types: ['Computer Screens', 'Office Environment'],
            air_quality_index: 45
          }
        },
        {
          user_id: user.id,
          category: 'lifestyle' as const,
          subcategory: 'physical_activity' as const,
          status: 'Former',
          details: 'Manufacturing facility with heavy machinery and industrial environment.',
          notes: 'Required safety equipment and regular health screenings.',
          started_on: '2018-06-01',
          ended_on: '2021-12-31',
          structured_data: {
            occupation_title: 'Manufacturing Technician',
            industry: 'Manufacturing',
            work_hours: 'Full-time',
            shift_type: 'Rotating shift',
            stress_level: 'High',
            environmental_conditions: ['Noise Pollution', 'Heavy Machinery', 'Safety Hazards'],
            occupational_risk_factors: ['Manual Lifting', 'Prolonged Standing', 'Heavy Machinery'],
            exposure_types: ['Noise', 'Vibration', 'Industrial Chemicals'],
            air_quality_index: 180
          }
        }
      ];

      const { error } = await supabase
        .from('social_history')
        .insert(sampleEntries);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Sample occupation data added successfully'
      });

      await fetchEntries();
      return true;
    } catch (error) {
      console.error('Error adding sample data:', error);
      toast({
        title: 'Error',
        description: 'Failed to add sample data',
        variant: 'destructive'
      });
      return false;
    }
  };

  useEffect(() => {
    if (user) {
      fetchEntries();
    }
  }, [user]);

  return {
    entries,
    isLoading,
    addEntry,
    updateEntry,
    deleteEntry,
    refreshEntries: fetchEntries,
    addSampleData
  };
};
