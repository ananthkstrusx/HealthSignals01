/**
 * Geocoding Service
 * Converts city, state, country to latitude/longitude coordinates
 */

interface GeocodeResult {
  latitude: number;
  longitude: number;
  timezone: string;
}

interface CityCoordinates {
  [key: string]: { lat: number; lng: number };
}

// Common city coordinates database (expandable)
const CITY_COORDINATES: CityCoordinates = {
  // North America
  'new york,ny,usa': { lat: 40.7128, lng: -74.0060 },
  'los angeles,ca,usa': { lat: 34.0522, lng: -118.2437 },
  'chicago,il,usa': { lat: 41.8781, lng: -87.6298 },
  'houston,tx,usa': { lat: 29.7604, lng: -95.3698 },
  'toronto,on,canada': { lat: 43.6532, lng: -79.3832 },
  'vancouver,bc,canada': { lat: 49.2827, lng: -123.1207 },
  
  // Europe
  'london,,uk': { lat: 51.5074, lng: -0.1278 },
  'paris,,france': { lat: 48.8566, lng: 2.3522 },
  'berlin,,germany': { lat: 52.5200, lng: 13.4050 },
  'madrid,,spain': { lat: 40.4168, lng: -3.7038 },
  'rome,,italy': { lat: 41.9028, lng: 12.4964 },
  
  // Asia
  'tokyo,,japan': { lat: 35.6762, lng: 139.6503 },
  'beijing,,china': { lat: 39.9042, lng: 116.4074 },
  'mumbai,,india': { lat: 19.0760, lng: 72.8777 },
  'bangalore,,india': { lat: 12.9716, lng: 77.5946 },
  'singapore,,singapore': { lat: 1.3521, lng: 103.8198 },
  'dubai,,uae': { lat: 25.2048, lng: 55.2708 },
  
  // Australia
  'sydney,,australia': { lat: -33.8688, lng: 151.2093 },
  'melbourne,,australia': { lat: -37.8136, lng: 144.9631 },
  
  // South America
  'sao paulo,,brazil': { lat: -23.5505, lng: -46.6333 },
  'buenos aires,,argentina': { lat: -34.6037, lng: -58.3816 },
};

/**
 * Get coordinates for a city/state/country combination
 */
export function geocodeLocation(
  city: string | undefined,
  state: string | undefined,
  country: string | undefined
): GeocodeResult | null {
  if (!city || !country) {
    console.warn('Geocoding requires at least city and country');
    return null;
  }

  // Normalize input
  const cityKey = [
    city.toLowerCase().trim(),
    state?.toLowerCase().trim() || '',
    country.toLowerCase().trim()
  ].join(',');

  // Check database
  const coords = CITY_COORDINATES[cityKey];
  if (coords) {
    return {
      latitude: coords.lat,
      longitude: coords.lng,
      timezone: '' // Will be filled from profile
    };
  }

  // Fallback to country-level coordinates if specific city not found
  const countryOnlyKey = `,${country.toLowerCase().trim()}`;
  const countryCoords = Object.entries(CITY_COORDINATES).find(
    ([key]) => key.endsWith(countryOnlyKey)
  );

  if (countryCoords) {
    console.warn(`Exact city not found, using country capital for ${city}`);
    return {
      latitude: countryCoords[1].lat,
      longitude: countryCoords[1].lng,
      timezone: ''
    };
  }

  console.warn(`Location not found in database: ${cityKey}`);
  return null;
}

/**
 * Validate that coordinates are within valid ranges
 */
export function validateCoordinates(lat: number, lng: number): boolean {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
