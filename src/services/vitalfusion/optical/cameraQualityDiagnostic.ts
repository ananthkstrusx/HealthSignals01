import { useUnifiedCamera } from '@/camera/useUnifiedCamera';
// @deprecated UnifiedCameraProvider migration
/**
 * VitalFusion AI - Camera Quality Diagnostic
 * Evaluates camera capabilities and calculates a 0-100 quality score.
 */

export interface CameraQualityResult {
  score: number; // 0-100
  resolution: { width: number; height: number };
  fps: number;
  sensorNoiseEstimate: number; // 0-1, lower is better
  warnings: string[];
  capabilities: {
    canLockExposure: boolean;
    canLockWhiteBalance: boolean;
    canLockGain: boolean;
    maxResolution: { width: number; height: number } | null;
    maxFps: number | null;
    bitDepth: number | null;
  };
}

const MIN_RESOLUTION_W = 1280;
const MIN_RESOLUTION_H = 720;
const PREFERRED_RESOLUTION_W = 1920;
const PREFERRED_RESOLUTION_H = 1080;
const MIN_FPS = 30;
const PREFERRED_FPS = 60;

/**
 * Diagnose camera quality from an active MediaStream.
 * Scores resolution (40%), FPS (30%), sensor noise (30%).
 */
export function diagnoseCameraQuality(stream: MediaStream): CameraQualityResult {
  const track = stream.getVideoTracks()[0];
  if (!track) {
    return {
      score: 0,
      resolution: { width: 0, height: 0 },
      fps: 0,
      sensorNoiseEstimate: 1,
      warnings: ['No video track found'],
      capabilities: { canLockExposure: false, canLockWhiteBalance: false, canLockGain: false, maxResolution: null, maxFps: null, bitDepth: null }};
  }

  const settings = track.getSettings();
  const width = settings.width ?? 640;
  const height = settings.height ?? 480;
  const fps = settings.frameRate ?? 30;

  // Capabilities detection
  let canLockExposure = false;
  let canLockWhiteBalance = false;
  let canLockGain = false;
  let maxResolution: { width: number; height: number } | null = null;
  let maxFps: number | null = null;

  try {
    const caps = (track as any).getCapabilities?.() as MediaTrackCapabilities | undefined;
    if (caps) {
      canLockExposure = !!(caps as any).exposureMode;
      canLockWhiteBalance = !!(caps as any).whiteBalanceMode;
      canLockGain = !!(caps as any).iso;
      if (caps.width?.max && caps.height?.max) {
        maxResolution = { width: caps.width.max, height: caps.height.max };
      }
      maxFps = caps.frameRate?.max ?? null;
    }
  } catch {
    // getCapabilities not supported
  }

  // --- Resolution score (0-100, weight 40%) ---
  const megapixels = width * height;
  const minMp = MIN_RESOLUTION_W * MIN_RESOLUTION_H;
  const prefMp = PREFERRED_RESOLUTION_W * PREFERRED_RESOLUTION_H;
  const resolutionScore = Math.min(100, Math.max(0,
    megapixels >= prefMp ? 100 :
    megapixels >= minMp ? 50 + 50 * ((megapixels - minMp) / (prefMp - minMp)) :
    50 * (megapixels / minMp)
  ));

  // --- FPS score (0-100, weight 30%) ---
  const fpsScore = Math.min(100, Math.max(0,
    fps >= PREFERRED_FPS ? 100 :
    fps >= MIN_FPS ? 50 + 50 * ((fps - MIN_FPS) / (PREFERRED_FPS - MIN_FPS)) :
    50 * (fps / MIN_FPS)
  ));

  // --- Sensor noise estimate (heuristic based on resolution and exposure lock) ---
  // Lower resolution cameras tend to have more noise; inability to lock exposure adds uncertainty
  let noiseEstimate = 0.5; // baseline
  if (megapixels >= prefMp) noiseEstimate -= 0.2;
  else if (megapixels < minMp) noiseEstimate += 0.2;
  if (canLockExposure) noiseEstimate -= 0.1;
  if (canLockGain) noiseEstimate -= 0.05;
  if (fps >= PREFERRED_FPS) noiseEstimate -= 0.1;
  noiseEstimate = Math.max(0, Math.min(1, noiseEstimate));

  const noiseScore = (1 - noiseEstimate) * 100;

  // --- Composite score ---
  const score = Math.round(resolutionScore * 0.4 + fpsScore * 0.3 + noiseScore * 0.3);

  // --- Warnings ---
  const warnings: string[] = [];
  if (width < MIN_RESOLUTION_W || height < MIN_RESOLUTION_H) {
    warnings.push(`Resolution ${width}x${height} is below minimum ${MIN_RESOLUTION_W}x${MIN_RESOLUTION_H}`);
  }
  if (fps < MIN_FPS) {
    warnings.push(`Frame rate ${fps} FPS is below minimum ${MIN_FPS} FPS`);
  }
  if (!canLockExposure) {
    warnings.push('Camera does not support exposure lock — brightness may fluctuate');
  }
  if (!canLockGain) {
    warnings.push('Camera does not support gain lock — channel normalization fallback active');
  }
  if (score < 50) {
    warnings.push('Camera quality may limit measurement accuracy');
  }

  console.log('📷 Camera Quality Diagnostic:', {
    score,
    resolution: `${width}x${height}`,
    fps: `${fps} FPS`,
    noiseEstimate: noiseEstimate.toFixed(2),
    canLockExposure,
    canLockWhiteBalance,
    canLockGain,
    warnings});

  return {
    score,
    resolution: { width, height },
    fps,
    sensorNoiseEstimate: noiseEstimate,
    warnings,
    capabilities: {
      canLockExposure,
      canLockWhiteBalance,
      canLockGain,
      maxResolution,
      maxFps,
      bitDepth: null, // Not available via standard Web APIs
    }};
}

/**
 * Request an optimal camera stream for physiological scanning.
 */
export async function requestOptimalCameraStream(): Promise<MediaStream> {
  const constraints: MediaStreamConstraints = {
    video: {
      width: { ideal: PREFERRED_RESOLUTION_W, min: MIN_RESOLUTION_W },
      height: { ideal: PREFERRED_RESOLUTION_H, min: MIN_RESOLUTION_H },
      frameRate: { ideal: PREFERRED_FPS, min: MIN_FPS },
      facingMode: 'user'},
    audio: false};

  try {
    return await acquireCameraStream(constraints);
  } catch {
    // Fallback to less strict constraints
    return await acquireCameraStream({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false});
  }
}
