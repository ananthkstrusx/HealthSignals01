/**
 * Simplified Device Adaptation API
 */

import { DeviceAdaptationEngine, type DeviceProfile } from './deviceAdaptation';

const engine = new DeviceAdaptationEngine();

export type { DeviceProfile };

/**
 * Apply device adaptation (simplified function)
 */
export const applyDeviceAdaptation = (
  biomarker: string,
  value: number,
  deviceProfile: DeviceProfile
): number => {
  const result = engine.applyDeviceCorrections(biomarker, value, deviceProfile.model, {
    r: 128,
    g: 128,
    b: 128,
  });
  return result.correctedValue;
};
