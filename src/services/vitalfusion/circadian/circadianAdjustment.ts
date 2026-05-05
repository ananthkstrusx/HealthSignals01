/**
 * Circadian Adjustment Node
 * Adjusts biomarker scores based on circadian rhythm factors
 */

import SunCalc from 'suncalc';

export interface CircadianInput {
  latitude: number;
  longitude: number;
  timestamp: Date;
  timezone: string;
  biomarkers: {
    sleepScore?: number;
    stressRecoveryScore?: number;
    hrv?: number;
    cognitiveHealthIndex?: number;
    // Additional circadian-sensitive biomarkers
    cortisol?: number;
    melatonin?: number;
    bodyTemperature?: number;
  };
}

export interface CircadianAdjustmentResult {
  adjustedBiomarkers: {
    sleepScore?: number;
    stressRecoveryScore?: number;
    hrv?: number;
    cognitiveHealthIndex?: number;
    cortisol?: number;
    melatonin?: number;
    bodyTemperature?: number;
  };
  metadata: {
    circadianAdjustmentFactor: number;
    daylightHours: number;
    sunrise: Date;
    sunset: Date;
    solarNoon: Date;
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    seasonalityFactor: number;
    urbanLightingFactor: number;
  };
}

// Optimal daylight hours (based on human circadian rhythm research)
const D_OPTIMAL = 12; // hours

// Circadian-sensitive biomarker weights (0-1, how much they're affected by circadian rhythm)
const CIRCADIAN_SENSITIVITY = {
  sleepScore: 0.8,
  stressRecoveryScore: 0.7,
  hrv: 0.6,
  cognitiveHealthIndex: 0.5,
  cortisol: 0.9,
  melatonin: 0.95,
  bodyTemperature: 0.4,
};

/**
 * Calculate sunrise and sunset times
 */
function calculateSolarTimes(
  latitude: number,
  longitude: number,
  date: Date
) {
  const times = SunCalc.getTimes(date, latitude, longitude);
  
  return {
    sunrise: times.sunrise,
    sunset: times.sunset,
    solarNoon: times.solarNoon,
    daylightHours: (times.sunset.getTime() - times.sunrise.getTime()) / (1000 * 60 * 60),
  };
}

/**
 * Determine time of day based on sun position
 */
function getTimeOfDay(
  currentTime: Date,
  sunrise: Date,
  sunset: Date,
  solarNoon: Date
): 'morning' | 'afternoon' | 'evening' | 'night' {
  const time = currentTime.getTime();
  
  if (time < sunrise.getTime()) return 'night';
  if (time < solarNoon.getTime()) return 'morning';
  if (time < sunset.getTime()) return 'afternoon';
  if (time < sunset.getTime() + 2 * 60 * 60 * 1000) return 'evening'; // 2 hours after sunset
  return 'night';
}

/**
 * Calculate seasonality factor based on day of year
 * Accounts for seasonal variations in circadian rhythm
 */
function calculateSeasonalityFactor(date: Date, latitude: number): number {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  
  // Northern hemisphere: peak in summer (day 172 = June 21)
  // Southern hemisphere: inverse
  const isNorthern = latitude >= 0;
  const peakDay = isNorthern ? 172 : 355;
  
  // Calculate distance from peak (0-182 days)
  const distanceFromPeak = Math.min(
    Math.abs(dayOfYear - peakDay),
    Math.abs(dayOfYear - peakDay + 365),
    Math.abs(dayOfYear - peakDay - 365)
  );
  
  // Normalize to 0.8-1.0 range (20% maximum seasonal impact)
  return 0.8 + (0.2 * (1 - distanceFromPeak / 182));
}

/**
 * Estimate urban lighting factor based on population density proxy
 * In production, this would use actual urban/rural classification
 */
function calculateUrbanLightingFactor(latitude: number, longitude: number): number {
  // For now, use a simplified model
  // Major cities have more artificial light disruption (0.85-0.95)
  // Rural areas have less disruption (0.95-1.0)
  
  // This is a placeholder - in production, integrate with urban database
  // or let user specify urban/rural setting
  return 0.95; // Default: minimal urban disruption
}

/**
 * Main Circadian Adjustment Function
 */
export function applyCircadianAdjustment(input: CircadianInput): CircadianAdjustmentResult {
  // Calculate solar times
  const solarTimes = calculateSolarTimes(
    input.latitude,
    input.longitude,
    input.timestamp
  );
  
  // Calculate daylight hours
  const D_actual = solarTimes.daylightHours;
  
  // Calculate base Circadian Adjustment Factor (CAF)
  let CAF = Math.min(D_actual / D_OPTIMAL, 1);
  
  // Apply seasonality adjustment
  const seasonalityFactor = calculateSeasonalityFactor(
    input.timestamp,
    input.latitude
  );
  CAF *= seasonalityFactor;
  
  // Apply urban lighting adjustment
  const urbanLightingFactor = calculateUrbanLightingFactor(
    input.latitude,
    input.longitude
  );
  CAF *= urbanLightingFactor;
  
  // Determine time of day
  const timeOfDay = getTimeOfDay(
    input.timestamp,
    solarTimes.sunrise,
    solarTimes.sunset,
    solarTimes.solarNoon
  );
  
  // Apply CAF to circadian-sensitive biomarkers
  const adjustedBiomarkers: CircadianAdjustmentResult['adjustedBiomarkers'] = {};
  
  for (const [biomarker, value] of Object.entries(input.biomarkers)) {
    if (value !== undefined) {
      const sensitivity = CIRCADIAN_SENSITIVITY[biomarker as keyof typeof CIRCADIAN_SENSITIVITY] || 0;
      
      // Apply weighted adjustment: 
      // Adjusted = Original * (1 - sensitivity + sensitivity * CAF)
      const adjustmentFactor = 1 - sensitivity + sensitivity * CAF;
      let adjustedValue = value * adjustmentFactor;
      
      // Additional time-of-day adjustments for specific biomarkers
      if (biomarker === 'cortisol') {
        // Cortisol peaks in morning, lowest at night
        const timeAdjustment = timeOfDay === 'morning' ? 1.1 : 
                               timeOfDay === 'night' ? 0.9 : 1.0;
        adjustedValue *= timeAdjustment;
      } else if (biomarker === 'melatonin') {
        // Melatonin peaks at night, lowest during day
        const timeAdjustment = timeOfDay === 'night' ? 1.15 : 
                               timeOfDay === 'morning' ? 0.85 : 1.0;
        adjustedValue *= timeAdjustment;
      }
      
      // Ensure values stay within valid ranges (0-100 for scores)
      if (biomarker.includes('Score') || biomarker.includes('Index')) {
        adjustedValue = Math.max(0, Math.min(100, adjustedValue));
      }
      
      adjustedBiomarkers[biomarker as keyof typeof adjustedBiomarkers] = adjustedValue;
    }
  }
  
  return {
    adjustedBiomarkers,
    metadata: {
      circadianAdjustmentFactor: CAF,
      daylightHours: D_actual,
      sunrise: solarTimes.sunrise,
      sunset: solarTimes.sunset,
      solarNoon: solarTimes.solarNoon,
      timeOfDay,
      seasonalityFactor,
      urbanLightingFactor,
    },
  };
}

/**
 * Helper function to validate circadian adjustment input
 */
export function validateCircadianInput(input: Partial<CircadianInput>): input is CircadianInput {
  if (!input.latitude || !input.longitude) {
    console.error('Missing latitude or longitude');
    return false;
  }
  
  if (input.latitude < -90 || input.latitude > 90) {
    console.error('Invalid latitude');
    return false;
  }
  
  if (input.longitude < -180 || input.longitude > 180) {
    console.error('Invalid longitude');
    return false;
  }
  
  if (!input.timestamp || !(input.timestamp instanceof Date)) {
    console.error('Missing or invalid timestamp');
    return false;
  }
  
  if (!input.biomarkers || Object.keys(input.biomarkers).length === 0) {
    console.error('Missing biomarkers data');
    return false;
  }
  
  return true;
}
