import { useCallback } from 'react';
import { useMobileDetection } from './useMobileDetection';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

type HapticType = 'light' | 'medium' | 'heavy';

export const useMobileCapacitor = () => {
  const { isNative } = useMobileDetection();

  const triggerHaptic = useCallback(async (type: HapticType = 'light') => {
    if (!isNative) return;

    try {
      const styleMap = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy
      };

      await Haptics.impact({ style: styleMap[type] });
    } catch (error) {
      console.warn('Haptics not available:', error);
    }
  }, [isNative]);

  const initializeCapacitor = useCallback(async () => {
    if (!isNative) return;

    try {
      // Initialize any Capacitor plugins here
      await StatusBar.setStyle({ style: Style.Light });
    } catch (error) {
      console.warn('Capacitor initialization failed:', error);
    }
  }, [isNative]);

  return {
    triggerHaptic,
    initializeCapacitor,
    isNative
  };
};
