import { useRef, useState, useCallback, useEffect } from 'react';

interface SegmentationOptions {
  enabled: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
}

export const useBackgroundSegmentation = ({ enabled, videoRef }: SegmentationOptions) => {
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const segmenterRef = useRef<any>(null);
  const animFrameRef = useRef<number>(0);
  const lastTimestampRef = useRef<number>(0);
  
  const [isSegmentationReady, setIsSegmentationReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [isEnabled, setIsEnabled] = useState(enabled);

  // Initialize MediaPipe Selfie Segmentation via tasks-vision
  const initSegmenter = useCallback(async (retryCount = 0) => {
    try {
      setIsLoading(true);
      const vision = await import('@mediapipe/tasks-vision');
      const { ImageSegmenter, FilesetResolver } = vision;

      const filesetResolver = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm'
      );

      const segmenter = await ImageSegmenter.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        outputCategoryMask: true,
        outputConfidenceMasks: false
      });

      segmenterRef.current = segmenter;
      setIsSegmentationReady(true);
      setIsLoading(false);
      console.log('✅ Background segmentation initialized');
    } catch (err) {
      console.warn(`⚠️ Segmentation init failed (attempt ${retryCount + 1}):`, err);
      if (retryCount < 2) {
        setTimeout(() => initSegmenter(retryCount + 1), 1000);
      } else {
        setIsSupported(false);
        setIsSegmentationReady(false);
        setIsLoading(false);
      }
    }
  }, []);

  // Render loop: composite subject on white background with edge smoothing
  const renderFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = displayCanvasRef.current;
    const segmenter = segmenterRef.current;

    if (!video || !canvas || !segmenter || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    const w = video.videoWidth;
    const h = video.videoHeight;

    if (w === 0 || h === 0) {
      animFrameRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    // Resize canvas to match video
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    try {
      // Ensure monotonically increasing timestamps
      let now = performance.now();
      if (now <= lastTimestampRef.current) {
        now = lastTimestampRef.current + 1;
      }
      lastTimestampRef.current = now;

      // Run segmentation
      const result = segmenter.segmentForVideo(video, now);
      const categoryMask = result?.categoryMask;

      if (!categoryMask) {
        // No mask — draw white bg + video (fallback)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(video, 0, 0, w, h);
        animFrameRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      const maskData = categoryMask.getAsUint8Array();

      // Create mask canvas for edge smoothing
      if (!maskCanvasRef.current) {
        maskCanvasRef.current = document.createElement('canvas');
      }
      const maskCanvas = maskCanvasRef.current;
      maskCanvas.width = w;
      maskCanvas.height = h;
      const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
      if (!maskCtx) {
        animFrameRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      // Build mask image: white where person, black where background
      const maskImageData = maskCtx.createImageData(w, h);
      const maskPixels = maskImageData.data;
      for (let i = 0; i < maskData.length; i++) {
        const alpha = maskData[i] > 0 ? 255 : 0;
        const idx = i * 4;
        maskPixels[idx] = alpha;
        maskPixels[idx + 1] = alpha;
        maskPixels[idx + 2] = alpha;
        maskPixels[idx + 3] = 255;
      }
      maskCtx.putImageData(maskImageData, 0, 0);

      // Apply slight blur for edge smoothing (feathering)
      maskCtx.filter = 'blur(3px)';
      maskCtx.drawImage(maskCanvas, 0, 0);
      maskCtx.filter = 'none';

      // Read back smoothed mask
      const smoothedMask = maskCtx.getImageData(0, 0, w, h);
      const smoothedPixels = smoothedMask.data;

      // Draw video to offscreen canvas
      if (!offscreenCanvasRef.current) {
        offscreenCanvasRef.current = document.createElement('canvas');
      }
      const offscreen = offscreenCanvasRef.current;
      offscreen.width = w;
      offscreen.height = h;
      const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) {
        animFrameRef.current = requestAnimationFrame(renderFrame);
        return;
      }

      offCtx.drawImage(video, 0, 0, w, h);
      const imageData = offCtx.getImageData(0, 0, w, h);
      const pixels = imageData.data;

      // Composite: blend person with white background using smoothed alpha
      for (let i = 0; i < maskData.length; i++) {
        const idx = i * 4;
        const alpha = smoothedPixels[idx] / 255; // 0 = background, 1 = person
        pixels[idx] = Math.round(pixels[idx] * alpha + 255 * (1 - alpha));
        pixels[idx + 1] = Math.round(pixels[idx + 1] * alpha + 255 * (1 - alpha));
        pixels[idx + 2] = Math.round(pixels[idx + 2] * alpha + 255 * (1 - alpha));
      }

      ctx.putImageData(imageData, 0, 0);
      categoryMask.close();
    } catch (err) {
      // On error, fall back to raw video frame
      ctx.drawImage(video, 0, 0, w, h);
    }

    animFrameRef.current = requestAnimationFrame(renderFrame);
  }, [videoRef]);

  // Start/stop render loop
  useEffect(() => {
    if (isEnabled && isSegmentationReady && isSupported) {
      console.log('🎬 Starting segmentation render loop');
      animFrameRef.current = requestAnimationFrame(renderFrame);
    }

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = 0;
      }
    };
  }, [isEnabled, isSegmentationReady, isSupported, renderFrame]);

  // Initialize on mount if enabled
  useEffect(() => {
    if (enabled) {
      initSegmenter();
    }

    return () => {
      if (segmenterRef.current) {
        try { segmenterRef.current.close(); } catch {}
        segmenterRef.current = null;
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [enabled, initSegmenter]);

  // Sync enabled prop
  useEffect(() => {
    setIsEnabled(enabled);
  }, [enabled]);

  const toggleSegmentation = useCallback(() => {
    setIsEnabled(prev => !prev);
  }, []);

  return {
    displayCanvasRef,
    isSegmentationReady,
    isLoading,
    isSupported,
    isEnabled,
    toggleSegmentation
  };
};
