
import { useEffect, useRef, useCallback } from 'react';
import { useMobileDetection } from './useMobileDetection';

interface GestureOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onEdgeSwipeRight?: () => void;
  threshold?: number;
  edgeThreshold?: number;
  enabled?: boolean;
}

export const useMobileGestures = (options: GestureOptions) => {
  const { isMobile } = useMobileDetection();
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const touchStartTime = useRef<number>(0);

  const {
    onSwipeLeft,
    onSwipeRight,
    onEdgeSwipeRight,
    threshold = 50,
    edgeThreshold = 20,
    enabled = true
  } = options;

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    touchStartTime.current = Date.now();
  }, []);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartX.current;
    const deltaY = Math.abs(touch.clientY - touchStartY.current);
    const deltaTime = Date.now() - touchStartTime.current;

    // Ignore if too slow or too vertical
    if (deltaTime > 500 || deltaY > Math.abs(deltaX)) return;

    // Edge swipe from left edge
    if (
      onEdgeSwipeRight &&
      touchStartX.current <= edgeThreshold &&
      deltaX > threshold
    ) {
      onEdgeSwipeRight();
      return;
    }

    // Regular swipes
    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0 && onSwipeRight) {
        onSwipeRight();
      } else if (deltaX < 0 && onSwipeLeft) {
        onSwipeLeft();
      }
    }
  }, [onSwipeLeft, onSwipeRight, onEdgeSwipeRight, threshold, edgeThreshold]);

  useEffect(() => {
    if (!isMobile || !enabled) return;

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isMobile, enabled, handleTouchStart, handleTouchEnd]);
};
