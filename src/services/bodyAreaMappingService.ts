
import { supabase } from '@/integrations/supabase/client';

export interface BodyAreaMapping {
  id: string;
  user_id: string;
  dermatology_analysis_id: string | null;
  body_region: string;
  specific_area: string;
  coordinates: Record<string, any>;
  area_description: string | null;
  lesion_count: number;
  area_size_cm2: number | null;
  anatomical_landmarks: Record<string, any>;
  previous_conditions: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreateBodyAreaMappingData {
  body_region: string;
  specific_area: string;
  coordinates?: Record<string, any>;
  area_description?: string;
  lesion_count?: number;
  area_size_cm2?: number;
  anatomical_landmarks?: Record<string, any>;
  previous_conditions?: Record<string, any>;
  dermatology_analysis_id?: string;
}

export class BodyAreaMappingService {
  static async createBodyAreaMapping(
    userId: string,
    data: CreateBodyAreaMappingData
  ): Promise<BodyAreaMapping> {
    const { data: result, error } = await supabase
      .from('body_area_mappings')
      .insert({
        user_id: userId,
        body_region: data.body_region,
        specific_area: data.specific_area,
        coordinates: data.coordinates || {},
        area_description: data.area_description,
        lesion_count: data.lesion_count || 1,
        area_size_cm2: data.area_size_cm2,
        anatomical_landmarks: data.anatomical_landmarks || {},
        previous_conditions: data.previous_conditions || {},
        dermatology_analysis_id: data.dermatology_analysis_id,
      })
      .select()
      .single();

    if (error) throw error;
    return {
      ...result,
      coordinates: result.coordinates as Record<string, any>,
      anatomical_landmarks: result.anatomical_landmarks as Record<string, any>,
      previous_conditions: result.previous_conditions as Record<string, any>,
    };
  }

  static async getUserBodyAreaMappings(userId: string): Promise<BodyAreaMapping[]> {
    const { data, error } = await supabase
      .from('body_area_mappings')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(item => ({
      ...item,
      coordinates: item.coordinates as Record<string, any>,
      anatomical_landmarks: item.anatomical_landmarks as Record<string, any>,
      previous_conditions: item.previous_conditions as Record<string, any>,
    }));
  }

  static async updateBodyAreaMapping(
    id: string,
    updates: Partial<CreateBodyAreaMappingData>
  ): Promise<BodyAreaMapping> {
    const { data, error } = await supabase
      .from('body_area_mappings')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return {
      ...data,
      coordinates: data.coordinates as Record<string, any>,
      anatomical_landmarks: data.anatomical_landmarks as Record<string, any>,
      previous_conditions: data.previous_conditions as Record<string, any>,
    };
  }

  static async deleteBodyAreaMapping(id: string): Promise<void> {
    const { error } = await supabase
      .from('body_area_mappings')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  static async linkToAnalysis(
    bodyAreaMappingId: string,
    dermatologyAnalysisId: string
  ): Promise<void> {
    const { error } = await supabase
      .from('body_area_mappings')
      .update({ dermatology_analysis_id: dermatologyAnalysisId })
      .eq('id', bodyAreaMappingId);

    if (error) throw error;
  }
}
