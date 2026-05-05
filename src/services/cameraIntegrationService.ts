import { supabase } from '@/integrations/supabase/client';

export interface CameraConfig {
  cameraId: string;
  streamUrl: string;
  userId: string;
  metadata?: {
    location?: string;
    cameraType?: 'hd' | '4k';
    resolution?: string;
    fps?: number;
  };
}

export interface CameraStatus {
  cameraId: string;
  status: 'active' | 'inactive' | 'error';
  uptime?: string;
  bandwidth?: string;
  resolution?: string;
  fps?: number;
  health?: {
    connection: string;
    latency: string;
    packetLoss: string;
  };
}

export interface AnalyticsRequest {
  cameraId: string;
  analysisType: 'motion' | 'fall_detection' | 'activity' | 'presence' | 'neuro_fall_risk' | 'all';
  videoFrameData?: string;
}

export class CameraIntegrationService {
  /**
   * Register a new HD camera for monitoring
   */
  static async registerCamera(config: CameraConfig) {
    try {
      console.log('📹 Registering camera:', config.cameraId);

      const { data, error } = await supabase.functions.invoke('camera-video-feed', {
        body: {
          action: 'register',
          cameraId: config.cameraId,
          streamUrl: config.streamUrl,
          userId: config.userId,
          metadata: config.metadata,
        },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error registering camera:', error);
      throw error;
    }
  }

  /**
   * Start video streaming from a camera
   */
  static async startStream(cameraId: string, userId: string, streamUrl?: string) {
    try {
      console.log('▶️ Starting stream for camera:', cameraId);

      const { data, error } = await supabase.functions.invoke('camera-video-feed', {
        body: {
          action: 'start',
          cameraId,
          userId,
          streamUrl,
        },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error starting stream:', error);
      throw error;
    }
  }

  /**
   * Stop video streaming from a camera
   */
  static async stopStream(cameraId: string, userId: string) {
    try {
      console.log('⏹️ Stopping stream for camera:', cameraId);

      const { data, error } = await supabase.functions.invoke('camera-video-feed', {
        body: {
          action: 'stop',
          cameraId,
          userId,
        },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error stopping stream:', error);
      throw error;
    }
  }

  /**
   * Get current camera status
   */
  static async getCameraStatus(cameraId: string, userId: string): Promise<CameraStatus> {
    try {
      console.log('ℹ️ Getting status for camera:', cameraId);

      const { data, error } = await supabase.functions.invoke('camera-video-feed', {
        body: {
          action: 'status',
          cameraId,
          userId,
        },
      });

      if (error) throw error;

      return data.camera;
    } catch (error) {
      console.error('Error getting camera status:', error);
      throw error;
    }
  }

  /**
   * Capture a snapshot from the camera
   */
  static async captureSnapshot(cameraId: string, userId: string) {
    try {
      console.log('📸 Capturing snapshot from camera:', cameraId);

      const { data, error } = await supabase.functions.invoke('camera-video-feed', {
        body: {
          action: 'snapshot',
          cameraId,
          userId,
        },
      });

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error capturing snapshot:', error);
      throw error;
    }
  }

  /**
   * Analyze video feed for various events
   */
  static async analyzeVideoFeed(request: AnalyticsRequest & { userId: string }) {
    try {
      console.log('🔍 Analyzing video feed:', request.cameraId);

      const { data, error } = await supabase.functions.invoke('camera-analytics', {
        body: {
          cameraId: request.cameraId,
          userId: request.userId,
          analysisType: request.analysisType,
          videoFrameData: request.videoFrameData,
          timestamp: new Date().toISOString(),
        },
      });

      if (error) throw error;

      return data.analytics;
    } catch (error) {
      console.error('Error analyzing video feed:', error);
      throw error;
    }
  }
}
