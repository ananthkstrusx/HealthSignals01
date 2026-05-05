
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Thermometer, Zap, Plus } from 'lucide-react';
import { useEnhancedVitals } from '@/hooks/biomarkers/useEnhancedVitals';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

const EnhancedVitalsPanel: React.FC = () => {
  const { user } = useAuth();
  const { readings, isLoading, addReading } = useEnhancedVitals(user?.id);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSampleVitals = async () => {
    if (!user?.id) return;
    
    setIsGenerating(true);
    try {
      const sampleVitals = {
        heart_rate: Math.floor(Math.random() * 40) + 60, // 60-100 bpm
        blood_pressure_systolic: Math.floor(Math.random() * 40) + 110, // 110-150 mmHg
        blood_pressure_diastolic: Math.floor(Math.random() * 20) + 70, // 70-90 mmHg
        respiratory_rate: Math.floor(Math.random() * 8) + 12, // 12-20 rpm
        oxygen_saturation: 95 + Math.random() * 5, // 95-100%
        body_temperature: 96.8 + Math.random() * 2.4, // 96.8-99.2°F
        heart_rate_variability: 30 + Math.random() * 50, // 30-80 ms
        pulse_pressure: Math.floor(Math.random() * 20) + 35, // 35-55 mmHg
        mean_arterial_pressure: Math.floor(Math.random() * 30) + 80, // 80-110 mmHg
        perfusion_index: 0.5 + Math.random() * 2.5, // 0.5-3.0
        stress_level: Math.floor(Math.random() * 10) + 1, // 1-10
        confidence_score: 85 + Math.floor(Math.random() * 15), // 85-100
        scan_duration: 60
      };

      await addReading(sampleVitals);
    } catch (error) {
      console.error('Error generating sample vitals:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const latestReading = readings[0];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Enhanced Vitals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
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
            <Heart className="h-5 w-5 text-red-500" />
            Enhanced Vitals Monitor
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {readings.length} readings
            </Badge>
            <Button
              onClick={generateSampleVitals}
              disabled={isGenerating}
              size="sm"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-1" />
              {isGenerating ? 'Generating...' : 'Generate Sample'}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {readings.length === 0 ? (
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No vitals readings yet</p>
            <Button onClick={generateSampleVitals} disabled={isGenerating}>
              <Plus className="h-4 w-4 mr-2" />
              Generate Sample Reading
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Latest Reading Summary */}
            {latestReading && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-3">Latest Reading</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <Heart className="h-6 w-6 text-red-500 mx-auto mb-1" />
                    <div className="text-lg font-bold text-red-600">{latestReading.heart_rate}</div>
                    <div className="text-xs text-gray-600">HR (bpm)</div>
                  </div>
                  <div className="text-center">
                    <Activity className="h-6 w-6 text-blue-500 mx-auto mb-1" />
                    <div className="text-lg font-bold text-blue-600">
                      {latestReading.blood_pressure_systolic}/{latestReading.blood_pressure_diastolic}
                    </div>
                    <div className="text-xs text-gray-600">BP (mmHg)</div>
                  </div>
                  <div className="text-center">
                    <Thermometer className="h-6 w-6 text-orange-500 mx-auto mb-1" />
                    <div className="text-lg font-bold text-orange-600">
                      {latestReading.body_temperature?.toFixed(1)}°F
                    </div>
                    <div className="text-xs text-gray-600">Temperature</div>
                  </div>
                  <div className="text-center">
                    <Zap className="h-6 w-6 text-green-500 mx-auto mb-1" />
                    <div className="text-lg font-bold text-green-600">
                      {latestReading.oxygen_saturation?.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">SpO2</div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-gray-500">
                  Recorded: {new Date(latestReading.reading_date).toLocaleString()}
                  <Badge variant="secondary" className="ml-2">
                    {latestReading.confidence_score}% confidence
                  </Badge>
                </div>
              </div>
            )}

            {/* Recent Readings List */}
            <div>
              <h4 className="font-medium mb-3">Recent Readings</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {readings.slice(0, 5).map((reading) => (
                  <div key={reading.id} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div className="grid grid-cols-3 gap-4 flex-1">
                        <div>
                          <span className="text-sm font-medium text-gray-600">HR:</span>
                          <span className="ml-1 text-red-600 font-bold">{reading.heart_rate} bpm</span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">BP:</span>
                          <span className="ml-1 text-blue-600 font-bold">
                            {reading.blood_pressure_systolic}/{reading.blood_pressure_diastolic}
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">SpO2:</span>
                          <span className="ml-1 text-green-600 font-bold">
                            {reading.oxygen_saturation?.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-500">
                          {new Date(reading.reading_date).toLocaleDateString()}
                        </div>
                        <Badge variant="outline" className="text-xs mt-1">
                          {reading.confidence_score}%
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EnhancedVitalsPanel;
