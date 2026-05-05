import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { userIdSchema, handleValidationError } from '../_shared/inputValidation.ts';

interface VideoFeedRequest {
  cameraId: string;
  streamUrl?: string;
  action: 'register' | 'start' | 'stop' | 'status' | 'snapshot';
  userId: string;
  metadata?: {
    location?: string;
    cameraType?: 'hd' | '4k';
    resolution?: string;
    fps?: number;
  };
}

interface CameraRegistry {
  cameraId: string;
  userId: string;
  streamUrl: string;
  status: 'active' | 'inactive' | 'error';
  metadata: any;
  registeredAt: string;
  lastActivity: string;
}

// Input validation schema
const requestSchema = z.object({
  cameraId: z.string().min(1).max(100),
  streamUrl: z.string().url().optional(),
  action: z.enum(['register', 'start', 'stop', 'status', 'snapshot']),
  userId: userIdSchema,
  metadata: z.object({
    location: z.string().optional(),
    cameraType: z.enum(['hd', '4k']).optional(),
    resolution: z.string().optional(),
    fps: z.number().optional()
  }).optional()
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📹 Camera video feed API called');

    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }

    const { cameraId, streamUrl, action, userId, metadata } = validationResult.data;

    console.log(`Action: ${action}, Camera ID: ${cameraId}, User ID: ${userId}`);

    let responseData: any = {};

    switch (action) {
      case 'register':
        // Register a new camera feed
        if (!streamUrl) {
          throw new Error('streamUrl is required for registration');
        }

        console.log(`📹 Registering camera: ${cameraId} with stream URL`);
        
        const cameraRegistry: CameraRegistry = {
          cameraId,
          userId,
          streamUrl,
          status: 'inactive',
          metadata: metadata || {},
          registeredAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        };

        // In production, store this in a database
        responseData = {
          success: true,
          message: 'Camera registered successfully',
          camera: cameraRegistry,
        };
        break;

      case 'start':
        // Start streaming from camera
        console.log(`▶️ Starting camera stream: ${cameraId}`);
        
        // In production, this would:
        // 1. Validate camera credentials
        // 2. Establish RTSP/WebRTC connection
        // 3. Start transcoding for web delivery
        
        responseData = {
          success: true,
          message: 'Camera stream started',
          streamStatus: {
            cameraId,
            status: 'active',
            streamUrl: streamUrl || `wss://stream.forecura.ai/camera/${cameraId}`,
            webRtcOffer: null, // Would contain WebRTC offer in production
            rtspUrl: streamUrl,
            startedAt: new Date().toISOString(),
          },
        };
        break;

      case 'stop':
        // Stop streaming from camera
        console.log(`⏹️ Stopping camera stream: ${cameraId}`);
        
        responseData = {
          success: true,
          message: 'Camera stream stopped',
          streamStatus: {
            cameraId,
            status: 'inactive',
            stoppedAt: new Date().toISOString(),
          },
        };
        break;

      case 'status':
        // Get current camera status
        console.log(`ℹ️ Checking camera status: ${cameraId}`);
        
        responseData = {
          success: true,
          camera: {
            cameraId,
            userId,
            status: 'active', // Would be fetched from database
            uptime: '2h 34m',
            bandwidth: '2.4 Mbps',
            resolution: metadata?.resolution || '1920x1080',
            fps: metadata?.fps || 30,
            lastSnapshot: new Date().toISOString(),
            health: {
              connection: 'good',
              latency: '45ms',
              packetLoss: '0.1%',
            },
          },
        };
        break;

      case 'snapshot':
        // Capture a snapshot from the camera
        console.log(`📸 Capturing snapshot from camera: ${cameraId}`);
        
        // In production, this would:
        // 1. Connect to camera stream
        // 2. Capture current frame
        // 3. Store in cloud storage
        // 4. Return image URL
        
        responseData = {
          success: true,
          message: 'Snapshot captured',
          snapshot: {
            cameraId,
            imageUrl: `https://storage.forecura.ai/snapshots/${cameraId}/${Date.now()}.jpg`,
            capturedAt: new Date().toISOString(),
            resolution: metadata?.resolution || '1920x1080',
          },
        };
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(
      JSON.stringify(responseData),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('❌ Error in camera video feed API:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Internal server error',
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
        status: 500,
      }
    );
  }
});
