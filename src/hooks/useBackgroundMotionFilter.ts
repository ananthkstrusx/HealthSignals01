import { useRef, useState, useCallback, useEffect } from 'react';

interface MotionFilterOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isScanning: boolean;
  faceRegion?: { x: number; y: number; width: number; height: number } | null;
}

export const useBackgroundMotionFilter = ({
  videoRef,
  canvasRef,
  isScanning,
  faceRegion
}: MotionFilterOptions) => {
  const previousFrameRef = useRef<ImageData | null>(null);
  const motionCheckIntervalRef = useRef<number>(0);
  
  const [backgroundMotionDetected, setBackgroundMotionDetected] = useState(false);
  const [faceMotionDetected, setFaceMotionDetected] = useState(false);

  const MOTION_THRESHOLD = 30; // pixel diff threshold
  const MOTION_PIXEL_RATIO = 0.05; // 5% of region pixels must change

  const checkMotion = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const w = video.videoWidth;
    const h = video.videoHeight;
    if (w === 0 || h === 0) return;

    // Use a smaller resolution for motion detection (perf)
    const scale = 0.25;
    const sw = Math.floor(w * scale);
    const sh = Math.floor(h * scale);

    canvas.width = sw;
    canvas.height = sh;
    ctx.drawImage(video, 0, 0, sw, sh);
    const currentFrame = ctx.getImageData(0, 0, sw, sh);

    if (!previousFrameRef.current || 
        previousFrameRef.current.width !== sw || 
        previousFrameRef.current.height !== sh) {
      previousFrameRef.current = currentFrame;
      return;
    }

    const prev = previousFrameRef.current.data;
    const curr = currentFrame.data;

    // Scale face region to detection resolution
    const scaledFace = faceRegion ? {
      x: Math.floor(faceRegion.x * scale),
      y: Math.floor(faceRegion.y * scale),
      w: Math.floor(faceRegion.width * scale),
      h: Math.floor(faceRegion.height * scale)
    } : null;

    let bgMotionPixels = 0;
    let bgTotalPixels = 0;
    let faceMotionPixels = 0;
    let faceTotalPixels = 0;

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = (y * sw + x) * 4;
        const diff = Math.abs(curr[idx] - prev[idx]) +
                     Math.abs(curr[idx + 1] - prev[idx + 1]) +
                     Math.abs(curr[idx + 2] - prev[idx + 2]);

        const isInFace = scaledFace && 
          x >= scaledFace.x && x < scaledFace.x + scaledFace.w &&
          y >= scaledFace.y && y < scaledFace.y + scaledFace.h;

        if (isInFace) {
          faceTotalPixels++;
          if (diff > MOTION_THRESHOLD) faceMotionPixels++;
        } else {
          bgTotalPixels++;
          if (diff > MOTION_THRESHOLD) bgMotionPixels++;
        }
      }
    }

    const bgRatio = bgTotalPixels > 0 ? bgMotionPixels / bgTotalPixels : 0;
    const faceRatio = faceTotalPixels > 0 ? faceMotionPixels / faceTotalPixels : 0;

    setBackgroundMotionDetected(bgRatio > MOTION_PIXEL_RATIO);
    setFaceMotionDetected(faceRatio > MOTION_PIXEL_RATIO);

    previousFrameRef.current = currentFrame;
  }, [videoRef, canvasRef, faceRegion]);

  useEffect(() => {
    if (!isScanning) {
      setBackgroundMotionDetected(false);
      setFaceMotionDetected(false);
      previousFrameRef.current = null;
      return;
    }

    // Check motion every 200ms during scanning
    motionCheckIntervalRef.current = window.setInterval(checkMotion, 200);

    return () => {
      if (motionCheckIntervalRef.current) {
        clearInterval(motionCheckIntervalRef.current);
      }
    };
  }, [isScanning, checkMotion]);

  return {
    backgroundMotionDetected,
    faceMotionDetected,
    motionMessage: faceMotionDetected ? 'Please remain still.' : null
  };
};
