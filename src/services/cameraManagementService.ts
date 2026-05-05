import { supabase } from '@/integrations/supabase/client';

export interface CameraConfig {
  id?: string;
  camera_id: string;
  name: string;
  location: string;
  area_type: 'common_area' | 'hallway' | 'dining' | 'recreation' | 'kitchen' | 'entrance' | 'garden' | 'other';
  stream_url?: string;
  status: 'active' | 'inactive' | 'error' | 'maintenance';
  metadata?: {
    cameraType?: 'hd' | '4k';
    resolution?: string;
    fps?: number;
    [key: string]: any;
  };
  is_bedroom: boolean;
  created_at?: string;
  updated_at?: string;
}

export class CameraManagementService {
  /**
   * Get all cameras for a user
   */
  static async getCameras(userId: string): Promise<CameraConfig[]> {
    try {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as CameraConfig[];
    } catch (error) {
      console.error('Error fetching cameras:', error);
      throw error;
    }
  }

  /**
   * Add a new camera
   */
  static async addCamera(userId: string, camera: Omit<CameraConfig, 'id' | 'created_at' | 'updated_at'>): Promise<CameraConfig> {
    try {
      // Prevent bedroom cameras
      if (camera.is_bedroom) {
        throw new Error('Bedroom cameras are not allowed for privacy reasons');
      }

      const { data, error } = await supabase
        .from('cameras')
        .insert([{
          user_id: userId,
          ...camera,
        }])
        .select()
        .single();

      if (error) throw error;
      return data as CameraConfig;
    } catch (error) {
      console.error('Error adding camera:', error);
      throw error;
    }
  }

  /**
   * Update camera configuration
   */
  static async updateCamera(cameraId: string, updates: Partial<CameraConfig>): Promise<CameraConfig> {
    try {
      // Prevent changing to bedroom
      if (updates.is_bedroom === true) {
        throw new Error('Cannot change camera to bedroom type');
      }

      const { data, error } = await supabase
        .from('cameras')
        .update(updates)
        .eq('id', cameraId)
        .select()
        .single();

      if (error) throw error;
      return data as CameraConfig;
    } catch (error) {
      console.error('Error updating camera:', error);
      throw error;
    }
  }

  /**
   * Delete a camera
   */
  static async deleteCamera(cameraId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('cameras')
        .delete()
        .eq('id', cameraId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting camera:', error);
      throw error;
    }
  }

  /**
   * Update camera status
   */
  static async updateCameraStatus(
    cameraId: string, 
    status: 'active' | 'inactive' | 'error' | 'maintenance'
  ): Promise<CameraConfig> {
    try {
      const { data, error } = await supabase
        .from('cameras')
        .update({ status })
        .eq('id', cameraId)
        .select()
        .single();

      if (error) throw error;
      return data as CameraConfig;
    } catch (error) {
      console.error('Error updating camera status:', error);
      throw error;
    }
  }

  /**
   * Get cameras by area type
   */
  static async getCamerasByAreaType(userId: string, areaType: string): Promise<CameraConfig[]> {
    try {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .eq('user_id', userId)
        .eq('area_type', areaType)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as CameraConfig[];
    } catch (error) {
      console.error('Error fetching cameras by area type:', error);
      throw error;
    }
  }

  /**
   * Get active cameras only
   */
  static async getActiveCameras(userId: string): Promise<CameraConfig[]> {
    try {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as CameraConfig[];
    } catch (error) {
      console.error('Error fetching active cameras:', error);
      throw error;
    }
  }
}
