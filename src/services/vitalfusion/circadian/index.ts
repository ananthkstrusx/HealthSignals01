/**
 * Circadian Adjustment Module
 * Main entry point for circadian rhythm-based biomarker adjustments
 */

import { supabase } from '@/integrations/supabase/client';
import { geocodeLocation, validateCoordinates } from './geocoding';
import {
  applyCircadianAdjustment,
  validateCircadianInput,
  CircadianInput,
  CircadianAdjustmentResult,
} from './circadianAdjustment';

export interface ProfileLocation {
  city?: string;
  state?: string;
  country?: string;
  timezone?: string;
}

export interface BiomarkerData {
  sleepScore?: number;
  stressRecoveryScore?: number;
  hrv?: number;
  cognitiveHealthIndex?: number;
  cortisol?: number;
  melatonin?: number;
  bodyTemperature?: number;
}

/**
 * Get user location from profile
 */
async function getUserLocation(userId: string): Promise<ProfileLocation | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('city, state, country, timezone')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching user location:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Failed to get user location:', error);
    return null;
  }
}

/**
 * Main function: Adjust biomarkers based on user's circadian rhythm
 */
export async function adjustBiomarkersForCircadianRhythm(
  userId: string,
  biomarkers: BiomarkerData,
  timestamp: Date = new Date()
): Promise<CircadianAdjustmentResult | null> {
  try {
    // 1. Get user location from profile
    const location = await getUserLocation(userId);
    
    if (!location || !location.city || !location.country) {
      console.warn('User location not fully specified in profile');
      return null;
    }

    // 2. Geocode location to coordinates
    const coords = geocodeLocation(location.city, location.state, location.country);
    
    if (!coords) {
      console.warn('Could not geocode user location');
      return null;
    }

    // Validate coordinates
    if (!validateCoordinates(coords.latitude, coords.longitude)) {
      console.error('Invalid coordinates');
      return null;
    }

    // 3. Prepare circadian input
    const circadianInput: CircadianInput = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      timestamp,
      timezone: location.timezone || 'UTC',
      biomarkers,
    };

    // 4. Validate input
    if (!validateCircadianInput(circadianInput)) {
      console.error('Invalid circadian input');
      return null;
    }

    // 5. Apply circadian adjustment
    const result = applyCircadianAdjustment(circadianInput);

    // 6. Log adjustment for audit trail
    console.log('Circadian adjustment applied:', {
      userId,
      location: `${location.city}, ${location.state || ''}, ${location.country}`,
      coordinates: { lat: coords.latitude, lng: coords.longitude },
      CAF: result.metadata.circadianAdjustmentFactor.toFixed(3),
      daylightHours: result.metadata.daylightHours.toFixed(2),
      timeOfDay: result.metadata.timeOfDay,
    });

    return result;
  } catch (error) {
    console.error('Error in circadian adjustment:', error);
    return null;
  }
}

/**
 * Helper: Check if user has complete location data
 */
export async function hasCompleteLocationData(userId: string): Promise<boolean> {
  const location = await getUserLocation(userId);
  return !!(
    location &&
    location.city &&
    location.country &&
    location.timezone
  );
}

/**
 * Export types and functions for use in other modules
 */
export type {
  CircadianInput,
  CircadianAdjustmentResult,
};

export {
  applyCircadianAdjustment,
  validateCircadianInput,
  geocodeLocation,
  validateCoordinates,
};
