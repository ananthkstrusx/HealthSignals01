import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface AnalyticsRequest {
  cameraId: string;
  userId: string;
  videoFrameData?: string; // Base64 encoded frame
  analysisType: 'motion' | 'fall_detection' | 'activity' | 'presence' | 'all';
  timestamp?: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔍 Camera analytics API called');

    const {
      cameraId,
      userId,
      videoFrameData,
      analysisType,
      timestamp,
    }: AnalyticsRequest = await req.json();

    console.log(`Camera: ${cameraId}, Analysis Type: ${analysisType}`);

    // Validate required fields
    if (!cameraId || !userId || !analysisType) {
      throw new Error('Missing required fields: cameraId, userId, or analysisType');
    }

    // Simulate AI-powered video analytics
    const analyticsResults: any = {
      cameraId,
      userId,
      timestamp: timestamp || new Date().toISOString(),
      analysisType,
    };

    // Generate different analytics based on type
    if (analysisType === 'motion' || analysisType === 'all') {
      analyticsResults.motionDetection = {
        detected: Math.random() > 0.5,
        intensity: Math.random() * 100,
        regions: [
          {
            x: Math.floor(Math.random() * 1920),
            y: Math.floor(Math.random() * 1080),
            width: 200,
            height: 200,
            confidence: 0.85 + Math.random() * 0.15,
          },
        ],
      };
    }

    if (analysisType === 'fall_detection' || analysisType === 'all') {
      const fallDetected = Math.random() > 0.95; // Low probability for simulation
      analyticsResults.fallDetection = {
        detected: fallDetected,
        confidence: fallDetected ? 0.92 : 0.05,
        posture: fallDetected ? 'prone' : 'standing',
        alert: fallDetected,
        location: {
          x: Math.floor(Math.random() * 1920),
          y: Math.floor(Math.random() * 1080),
        },
      };
    }

    if (analysisType === 'activity' || analysisType === 'all') {
      const activities = ['sitting', 'standing', 'walking', 'lying', 'exercising'];
      analyticsResults.activityRecognition = {
        primaryActivity: activities[Math.floor(Math.random() * activities.length)],
        confidence: 0.75 + Math.random() * 0.25,
        duration: Math.floor(Math.random() * 3600), // seconds
        activityHistory: [
          {
            activity: 'walking',
            startTime: new Date(Date.now() - 3600000).toISOString(),
            duration: 1200,
          },
          {
            activity: 'sitting',
            startTime: new Date(Date.now() - 7200000).toISOString(),
            duration: 2400,
          },
        ],
      };
    }

    if (analysisType === 'presence' || analysisType === 'all') {
      analyticsResults.presenceDetection = {
        personDetected: Math.random() > 0.3,
        personCount: Math.floor(Math.random() * 3),
        facesDetected: Math.floor(Math.random() * 2),
        confidence: 0.88,
        boundingBoxes: [
          {
            x: 500,
            y: 300,
            width: 400,
            height: 600,
            personId: 'person_1',
            confidence: 0.92,
          },
        ],
      };
    }

    // Add AI insights
    analyticsResults.insights = {
      riskLevel: Math.random() > 0.8 ? 'high' : Math.random() > 0.5 ? 'medium' : 'low',
      recommendations: [
        'Regular activity detected - maintaining good mobility',
        'No fall incidents detected in the last 24 hours',
        'Normal movement patterns observed',
      ],
      alerts: [],
    };

    console.log('✅ Analytics completed successfully');

    return new Response(
      JSON.stringify({
        success: true,
        analytics: analyticsResults,
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('❌ Error in camera analytics API:', error);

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
