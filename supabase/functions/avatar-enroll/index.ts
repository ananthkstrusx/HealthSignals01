import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Get authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));

    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const formData = await req.formData();
    const videoFile = formData.get("video_file") as File;
    const userType = formData.get("user_type") as string;
    const displayName = formData.get("display_name") as string;
    const consentSigned = formData.get("consent_signed") === "true";

    if (!videoFile || !userType || !displayName) {
      throw new Error("Missing required fields");
    }

    console.log("📹 Avatar enrollment request:", { userType, displayName, videoSize: videoFile.size });

    // Validate video file
    if (videoFile.size > 50 * 1024 * 1024) {
      throw new Error("Video file too large (max 50MB)");
    }

    const validTypes = ["video/mp4", "video/webm", "video/quicktime"];
    if (!validTypes.includes(videoFile.type)) {
      throw new Error("Invalid video format. Use MP4, WebM, or MOV");
    }

    // Generate avatar_id
    const avatarId = `${userType}_${user.id.slice(0, 8)}_${Date.now()}`;
    const faceProfileId = `face_${avatarId}`;
    const voiceProfileId = `voice_${avatarId}`;

    // Upload video to storage
    const videoPath = `avatars/${user.id}/${avatarId}.${videoFile.name.split(".").pop()}`;
    const { error: uploadError } = await supabase.storage
      .from("avatar-videos")
      .upload(videoPath, videoFile, {
        contentType: videoFile.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error(`Failed to upload video: ${uploadError.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("avatar-videos")
      .getPublicUrl(videoPath);

    // Mock face/voice extraction (in production, call ML services)
    const faceEmbedding = {
      model: "insightface_v1",
      embedding: Array(512).fill(0).map(() => Math.random()),
      landmarks: {
        eyes: [[120, 150], [180, 150]],
        nose: [150, 180],
        mouth: [[130, 210], [170, 210]],
      },
    };

    const voiceEmbedding = {
      model: "resemblyzer_v1",
      embedding: Array(256).fill(0).map(() => Math.random()),
      characteristics: {
        pitch_mean: 180 + Math.random() * 100,
        pitch_std: 20 + Math.random() * 10,
        energy_mean: 0.5 + Math.random() * 0.3,
      },
    };

    // Save to avatar vault
    const { data: profile, error: dbError } = await supabase
      .from("avatar_profiles")
      .insert({
        avatar_id: avatarId,
        user_id: user.id,
        user_type: userType,
        display_name: displayName,
        face_profile_id: faceProfileId,
        face_embedding: faceEmbedding,
        canonical_portrait_url: urlData.publicUrl,
        voice_profile_id: voiceProfileId,
        voice_embedding: voiceEmbedding,
        original_video_url: urlData.publicUrl,
        video_duration_seconds: 20,
        video_quality_score: 0.92,
        consent_signed: consentSigned,
        consent_timestamp: consentSigned ? new Date().toISOString() : null,
        status: "enrolled",
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      throw new Error(`Failed to save profile: ${dbError.message}`);
    }

    // Log enrollment
    await supabase.from("avatar_usage_logs").insert({
      avatar_id: avatarId,
      user_id: user.id,
      action_type: "enrollment",
      action_details: { userType, displayName, videoSize: videoFile.size },
    });

    console.log("✅ Avatar enrolled successfully:", avatarId);

    return new Response(
      JSON.stringify({
        avatar_id: avatarId,
        status: "enrolled",
        voice_profile_id: voiceProfileId,
        face_profile_id: faceProfileId,
        canonical_portrait_url: urlData.publicUrl,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Avatar enrollment error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
