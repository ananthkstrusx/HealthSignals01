import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

interface LocationData {
  latitude: number;
  longitude: number;
}

interface WeatherData {
  temperature: number;
  humidity: number;
  light_index: number;
  pressure: number;
  uv_index: number;
  visibility: number;
  weather_description: string;
  location: string;
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { latitude, longitude } = await req.json() as LocationData;
    
    if (!latitude || !longitude) {
      throw new Error('Latitude and longitude are required');
    }

    console.log(`Fetching weather data for coordinates: ${latitude}, ${longitude}`);

    // Using Open-Meteo API - completely free, no API key required
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,surface_pressure,weather_code,cloud_cover,wind_speed_10m&daily=uv_index_max&timezone=auto`
    );

    if (!weatherResponse.ok) {
      throw new Error(`Weather API error: ${weatherResponse.status}`);
    }

    const weatherData = await weatherResponse.json();

    // Calculate light index based on time and cloud cover
    const calculateLightIndex = (cloudCover: number): number => {
      const currentHour = new Date().getHours();
      
      // Base light index on time of day
      let baseLight = 0;
      if (currentHour >= 6 && currentHour <= 18) {
        // Daytime - peak at noon
        const distanceFromNoon = Math.abs(12 - currentHour);
        baseLight = Math.max(0, 100 - (distanceFromNoon * 10));
      } else {
        // Nighttime
        baseLight = 5;
      }
      
      // Adjust for cloud cover (0-100%)
      const cloudReduction = (cloudCover / 100) * 40;
      
      return Math.max(0, Math.min(100, baseLight - cloudReduction));
    };

    // Map weather codes to descriptions
    const getWeatherDescription = (code: number): string => {
      const weatherCodes: Record<number, string> = {
        0: 'clear sky',
        1: 'mainly clear',
        2: 'partly cloudy',
        3: 'overcast',
        45: 'foggy',
        48: 'depositing rime fog',
        51: 'light drizzle',
        53: 'moderate drizzle',
        55: 'dense drizzle',
        61: 'slight rain',
        63: 'moderate rain',
        65: 'heavy rain',
        71: 'slight snow',
        73: 'moderate snow',
        75: 'heavy snow',
        77: 'snow grains',
        80: 'slight rain showers',
        81: 'moderate rain showers',
        82: 'violent rain showers',
        85: 'slight snow showers',
        86: 'heavy snow showers',
        95: 'thunderstorm',
        96: 'thunderstorm with slight hail',
        99: 'thunderstorm with heavy hail'
      };
      return weatherCodes[code] || 'unknown';
    };

    const current = weatherData.current;
    const daily = weatherData.daily;

    const environmentalData: WeatherData = {
      temperature: Math.round(current.temperature_2m * 10) / 10,
      humidity: current.relative_humidity_2m,
      light_index: Math.round(calculateLightIndex(current.cloud_cover || 0)),
      pressure: Math.round(current.surface_pressure),
      uv_index: daily?.uv_index_max?.[0] || 0,
      visibility: 10, // Open-Meteo doesn't provide visibility, default to 10km
      weather_description: getWeatherDescription(current.weather_code),
      location: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`
    };

    console.log('Environmental data calculated:', environmentalData);

    return new Response(
      JSON.stringify({
        success: true,
        data: environmentalData,
        coordinates: { latitude, longitude },
        timestamp: new Date().toISOString()
      }),
      {
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    );

  } catch (error) {
    console.error('Environmental data error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: (error instanceof Error ? error.message : String(error)) || 'Failed to fetch environmental data'
      }),
      {
        status: 400,
        headers: { 
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    );
  }
});
