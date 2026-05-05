
import { useState, useEffect, useCallback } from 'react';

interface ResponsiveLayout {
  containerSize: { width: number; height: number };
  aspectRatio: number;
  overlayScale: number;
  statusIndicatorPositions: {
    camera: { top: string; right: string };
    face: { top: string; right: string };
    lighting: { top: string; right: string };
  };
  faceOvalDimensions: {
    width: number;
    height: number;
    centerX: number;
    centerY: number;
  };
}

export const useResponsiveCameraLayout = () => {
  const [layout, setLayout] = useState<ResponsiveLayout>({
    containerSize: { width: 400, height: 533 }, // 3:4 aspect ratio
    aspectRatio: 3/4,
    overlayScale: 1,
    statusIndicatorPositions: {
      camera: { top: '8px', right: '8px' },
      face: { top: '40px', right: '8px' },
      lighting: { top: '72px', right: '8px' }
    },
    faceOvalDimensions: {
      width: 176, // 22% of 400px (height * 0.22)
      height: 128, // 32% of 400px (width * 0.32)
      centerX: 200, // width / 2
      centerY: 160  // height * 0.4
    }
  });

  const [screenSize, setScreenSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  });

  // Device and screen detection
  const getDeviceType = useCallback(() => {
    const width = screenSize.width;
    if (width < 640) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  }, [screenSize.width]);

  // Calculate optimal container size maintaining 3:4 aspect ratio
  const calculateOptimalSize = useCallback(() => {
    const deviceType = getDeviceType();
    const { width: screenWidth, height: screenHeight } = screenSize;
    
    let maxWidth, maxHeight;
    
    switch (deviceType) {
      case 'mobile':
        maxWidth = Math.min(screenWidth * 0.9, 350);
        maxHeight = screenHeight * 0.6;
        break;
      case 'tablet':
        maxWidth = Math.min(screenWidth * 0.7, 450);
        maxHeight = screenHeight * 0.7;
        break;
      default: // desktop
        maxWidth = Math.min(screenWidth * 0.4, 500);
        maxHeight = screenHeight * 0.8;
    }
    
    // Maintain 3:4 aspect ratio (width:height)
    const aspectRatio = 3/4;
    const widthBasedHeight = maxWidth / aspectRatio;
    const heightBasedWidth = maxHeight * aspectRatio;
    
    let finalWidth, finalHeight;
    
    if (widthBasedHeight <= maxHeight) {
      finalWidth = maxWidth;
      finalHeight = widthBasedHeight;
    } else {
      finalWidth = heightBasedWidth;
      finalHeight = maxHeight;
    }
    
    return {
      width: Math.floor(finalWidth),
      height: Math.floor(finalHeight)
    };
  }, [screenSize, getDeviceType]);

  // Calculate responsive overlay scale
  const calculateOverlayScale = useCallback((containerWidth: number) => {
    const baseWidth = 400; // Reference width for scaling
    return Math.max(0.7, Math.min(1.3, containerWidth / baseWidth));
  }, []);

  // Calculate responsive status indicator positions
  const calculateStatusPositions = useCallback((containerSize: { width: number; height: number }) => {
    const scale = containerSize.width / 400; // Scale based on reference width
    const baseOffset = Math.max(8, 8 * scale);
    const verticalSpacing = Math.max(32, 32 * scale);
    
    return {
      camera: { 
        top: `${baseOffset}px`, 
        right: `${baseOffset}px` 
      },
      face: { 
        top: `${baseOffset + verticalSpacing}px`, 
        right: `${baseOffset}px` 
      },
      lighting: { 
        top: `${baseOffset + verticalSpacing * 2}px`, 
        right: `${baseOffset}px` 
      }
    };
  }, []);

  // Calculate adaptive face oval dimensions
  const calculateFaceOvalDimensions = useCallback((containerSize: { width: number; height: number }) => {
    // Maintain proportional sizing based on container
    const centerX = containerSize.width / 2;
    const centerY = containerSize.height * 0.4; // 40% from top
    
    // Oval dimensions as percentages of container size
    const width = containerSize.height * 0.22; // 22% of height
    const height = containerSize.width * 0.32;  // 32% of width
    
    return {
      width: Math.floor(width),
      height: Math.floor(height),
      centerX: Math.floor(centerX),
      centerY: Math.floor(centerY)
    };
  }, []);

  // Update layout when screen size changes
  const updateLayout = useCallback(() => {
    const containerSize = calculateOptimalSize();
    const overlayScale = calculateOverlayScale(containerSize.width);
    const statusPositions = calculateStatusPositions(containerSize);
    const faceOvalDimensions = calculateFaceOvalDimensions(containerSize);
    
    const newLayout: ResponsiveLayout = {
      containerSize,
      aspectRatio: 3/4,
      overlayScale,
      statusIndicatorPositions: statusPositions,
      faceOvalDimensions
    };
    
    setLayout(newLayout);
    
    console.log('📱 Layout updated:', {
      device: getDeviceType(),
      containerSize,
      overlayScale,
      faceOval: faceOvalDimensions
    });
  }, [
    calculateOptimalSize,
    calculateOverlayScale,
    calculateStatusPositions,
    calculateFaceOvalDimensions,
    getDeviceType
  ]);

  // Handle screen size changes
  useEffect(() => {
    const handleResize = () => {
      setScreenSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    // Handle orientation change on mobile
    const handleOrientationChange = () => {
      setTimeout(() => {
        setScreenSize({
          width: window.innerWidth,
          height: window.innerHeight
        });
      }, 100); // Small delay to ensure dimensions are updated
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  // Update layout when screen size changes
  useEffect(() => {
    updateLayout();
  }, [updateLayout]);

  // Get responsive styles for camera container
  const getCameraContainerStyles = useCallback(() => {
    const { containerSize } = layout;
    return {
      width: `${containerSize.width}px`,
      height: `${containerSize.height}px`,
      maxWidth: '100%',
      aspectRatio: '3/4',
      position: 'relative' as const,
      overflow: 'hidden' as const,
      borderRadius: '0.5rem',
      backgroundColor: '#f3f4f6'
    };
  }, [layout]);

  // Get responsive styles for status indicators
  const getStatusIndicatorStyles = useCallback((type: 'camera' | 'face' | 'lighting') => {
    const position = layout.statusIndicatorPositions[type];
    const scale = layout.overlayScale;
    
    return {
      position: 'absolute' as const,
      top: position.top,
      right: position.right,
      zIndex: 40,
      transform: `scale(${Math.max(0.8, scale)})`,
      transformOrigin: 'top right'
    };
  }, [layout]);

  // Get responsive styles for face oval overlay
  const getFaceOvalStyles = useCallback(() => {
    const { faceOvalDimensions, overlayScale } = layout;
    
    return {
      position: 'absolute' as const,
      inset: 0,
      pointerEvents: 'none' as const,
      transform: `scale(${overlayScale})`,
      transformOrigin: 'center',
      zIndex: 5
    };
  }, [layout]);

  return {
    layout,
    deviceType: getDeviceType(),
    getCameraContainerStyles,
    getStatusIndicatorStyles,
    getFaceOvalStyles,
    updateLayout
  };
};
