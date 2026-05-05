import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  MapPin, 
  Thermometer, 
  Droplets, 
  Sun, 
  Gauge, 
  Eye, 
  Loader2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useEnvironmentalData } from '@/hooks/useEnvironmentalData';

interface EnvironmentalDataCardProps {
  onDataUpdate?: (data: any) => void;
}

export const EnvironmentalDataCard: React.FC<EnvironmentalDataCardProps> = ({
  onDataUpdate
}) => {
  const { 
    data, 
    loading, 
    error, 
    coordinates, 
    locationError, 
    fetchEnvironmentalData 
  } = useEnvironmentalData(true); // Enable auto-fetch when GPS coordinates are available

  const handleFetchData = async () => {
    try {
      const environmentalData = await fetchEnvironmentalData();
      if (environmentalData && onDataUpdate) {
        onDataUpdate(environmentalData);
      }
    } catch (err) {
      console.error('Failed to fetch environmental data:', err);
    }
  };

  const getLightQuality = (lightIndex: number) => {
    if (lightIndex >= 80) return { label: 'Excellent', color: 'bg-green-500' };
    if (lightIndex >= 60) return { label: 'Good', color: 'bg-yellow-500' };
    if (lightIndex >= 40) return { label: 'Fair', color: 'bg-orange-500' };
    return { label: 'Poor', color: 'bg-red-500' };
  };

  const getHumidityLevel = (humidity: number) => {
    if (humidity >= 70) return { label: 'High', color: 'bg-blue-500' };
    if (humidity >= 40) return { label: 'Normal', color: 'bg-green-500' };
    return { label: 'Low', color: 'bg-orange-500' };
  };

  if (locationError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            Location Access Required
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Environmental data collection requires location access for accurate light, temperature, and humidity readings.
          </p>
          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
            {locationError}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Environmental Data Collection
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleFetchData}
            disabled={loading || !coordinates.latitude}
          >
            {loading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {loading ? 'Getting Data...' : 'Get Current Data'}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {coordinates.latitude && coordinates.longitude && (
          <div className="text-xs text-muted-foreground mb-4">
            Location: {coordinates.latitude.toFixed(4)}, {coordinates.longitude.toFixed(4)}
          </div>
        )}

        {error && (
          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {data ? (
          <div className="space-y-4">
            <div className="text-sm font-medium text-muted-foreground">
              {data.location} • {data.weather_description}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1 text-xs font-medium">
                  <Thermometer className="h-3 w-3" />
                  Temperature
                </div>
                <div className="text-lg font-bold">{data.temperature}°C</div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1 text-xs font-medium">
                  <Droplets className="h-3 w-3" />
                  Humidity
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-lg font-bold">{data.humidity}%</div>
                  <Badge 
                    variant="secondary" 
                    className={`text-xs ${getHumidityLevel(data.humidity).color} text-white`}
                  >
                    {getHumidityLevel(data.humidity).label}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1 text-xs font-medium">
                  <Sun className="h-3 w-3" />
                  Light Index
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-lg font-bold">{data.light_index}</div>
                  <Badge 
                    variant="secondary" 
                    className={`text-xs ${getLightQuality(data.light_index).color} text-white`}
                  >
                    {getLightQuality(data.light_index).label}
                  </Badge>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1 text-xs font-medium">
                  <Gauge className="h-3 w-3" />
                  Pressure
                </div>
                <div className="text-lg font-bold">{data.pressure} hPa</div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1 text-xs font-medium">
                  <Eye className="h-3 w-3" />
                  Visibility
                </div>
                <div className="text-lg font-bold">{data.visibility} km</div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground pt-2 border-t">
              Environmental data automatically collected based on GPS location for enhanced biomarker validation accuracy
            </div>
          </div>
        ) : !loading && (
          <div className="text-center text-muted-foreground py-8">
            <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Click "Get Current Data" to collect environmental conditions</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};