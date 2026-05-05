import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGeolocation } from './useGeolocation';

interface EnvironmentalData {
  temperature: number;
  humidity: number;
  light_index: number;
  pressure: number;
  uv_index: number;
  visibility: number;
  weather_description: string;
  location: string;
}

interface EnvironmentalState {
  data: EnvironmentalData | null;
  loading: boolean;
  error: string | null;
}

export const useEnvironmentalData = (autoFetch: boolean = false) => {
  const [state, setState] = useState<EnvironmentalState>({
    data: null,
    loading: false,
    error: null,
  });

  const { latitude, longitude, error: locationError } = useGeolocation();

  const fetchEnvironmentalData = async (lat?: number, lng?: number) => {
    const targetLat = lat || latitude;
    const targetLng = lng || longitude;

    if (!targetLat || !targetLng) {
      setState(prev => ({
        ...prev,
        error: 'Location coordinates are required',
        loading: false,
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const { data, error } = await supabase.functions.invoke('get-environmental-data', {
        body: {
          latitude: targetLat,
          longitude: targetLng,
        },
      });

      if (error) {
        console.warn('Environmental data service unavailable:', error.message);
        setState({
          data: null,
          loading: false,
          error: 'Environmental data service is currently unavailable',
        });
        return null;
      }

      if (!data?.success) {
        console.warn('Environmental data request unsuccessful:', data);
        setState({
          data: null,
          loading: false,
          error: 'Environmental data service is currently unavailable',
        });
        return null;
      }

      setState({
        data: data.data,
        loading: false,
        error: null,
      });

      return data.data;
    } catch (err) {
      console.warn('Failed to fetch environmental data:', err);
      setState({
        data: null,
        loading: false,
        error: 'Environmental data service is currently unavailable',
      });
      return null;
    }
  };

  // Auto-fetch when location is available and autoFetch is enabled
  useEffect(() => {
    if (autoFetch && latitude && longitude && !locationError) {
      fetchEnvironmentalData();
    }
  }, [latitude, longitude, locationError, autoFetch]);

  return {
    ...state,
    coordinates: { latitude, longitude },
    locationError,
    fetchEnvironmentalData,
  };
};