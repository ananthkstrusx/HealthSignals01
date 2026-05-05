
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Droplets, Zap, Plus, TrendingUp } from 'lucide-react';
import { useAdvancedBiomarkers } from '@/hooks/biomarkers/useAdvancedBiomarkers';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

const AdvancedBiomarkersPanel: React.FC = () => {
  const { user } = useAuth();
  const { readings, isLoading, addReading } = useAdvancedBiomarkers(user?.id);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSampleBiomarkers = async () => {
    if (!user?.id) return;
    
    setIsGenerating(true);
    try {
      const sampleBiomarkers = {
        hemoglobin: 12.0 + Math.random() * 4.0, // 12.0-16.0 g/dL
        hematocrit: 35.0 + Math.random() * 15.0, // 35.0-50.0%
        hba1c: 4.5 + Math.random() * 2.5, // 4.5-7.0%
        blood_glucose: 70 + Math.floor(Math.random() * 60), // 70-130 mg/dL
        total_cholesterol: 150 + Math.floor(Math.random() * 100), // 150-250 mg/dL
        ldl_cholesterol: 60 + Math.floor(Math.random() * 100), // 60-160 mg/dL
        hdl_cholesterol: 35 + Math.floor(Math.random() * 45), // 35-80 mg/dL
        triglycerides: 75 + Math.floor(Math.random() * 125), // 75-200 mg/dL
        bilirubin: 0.2 + Math.random() * 1.0, // 0.2-1.2 mg/dL
        albumin: 3.5 + Math.random() * 1.5, // 3.5-5.0 g/dL
        creatinine: 0.6 + Math.random() * 0.8, // 0.6-1.4 mg/dL
        blood_urea_nitrogen: 7 + Math.floor(Math.random() * 18), // 7-25 mg/dL
        stpi_score: Math.random() * 10, // 0-10 scale
        melanin_index: Math.random() * 100, // 0-100 scale
        custom_biomarker_index: Math.random() * 50, // 0-50 scale
        inflammatory_markers: {
          crp: 0.1 + Math.random() * 2.9, // C-reactive protein
          esr: 2 + Math.random() * 28, // Erythrocyte sedimentation rate
          il6: 0.5 + Math.random() * 4.5 // Interleukin-6
        },
        metabolic_markers: {
          insulin: 2.0 + Math.random() * 23.0, // Insulin μU/mL
          cortisol: 6.0 + Math.random() * 17.0, // Cortisol μg/dL
          thyroid_tsh: 0.4 + Math.random() * 4.1 // TSH mIU/L
        },
        confidence_score: 85 + Math.floor(Math.random() * 15), // 85-100
        processing_metadata: {
          scan_quality: 'high',
          processing_time_ms: 2500 + Math.floor(Math.random() * 1000),
          algorithm_version: 'v2.1.3'
        }
      };

      await addReading(sampleBiomarkers);
    } catch (error) {
      console.error('Error generating sample biomarkers:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const latestReading = readings[0];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Advanced Biomarkers</CardTitle>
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
            <Droplets className="h-5 w-5 text-blue-500" />
            Advanced Biomarkers Analysis
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {readings.length} readings
            </Badge>
            <Button
              onClick={generateSampleBiomarkers}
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
            <Droplets className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No biomarkers readings yet</p>
            <Button onClick={generateSampleBiomarkers} disabled={isGenerating}>
              <Plus className="h-4 w-4 mr-2" />
              Generate Sample Reading
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Latest Reading Summary */}
            {latestReading && (
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <h4 className="font-medium text-green-900 mb-3">Latest Biomarkers</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-red-600">
                      {latestReading.hemoglobin?.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">Hemoglobin (g/dL)</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">
                      {latestReading.hba1c?.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">HbA1c</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-orange-600">
                      {latestReading.total_cholesterol}
                    </div>
                    <div className="text-xs text-gray-600">Total Chol (mg/dL)</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">
                      {latestReading.blood_glucose}
                    </div>
                    <div className="text-xs text-gray-600">Glucose (mg/dL)</div>
                  </div>
                </div>
                
                {/* Proprietary Biomarkers */}
                <div className="mt-4 pt-3 border-t border-green-200">
                  <h5 className="text-sm font-medium text-green-800 mb-2">Forecura Proprietary Biomarkers</h5>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-bold text-purple-600">
                        {latestReading.stpi_score?.toFixed(2)}
                      </div>
                      <div className="text-xs text-gray-600">STPI Score</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-amber-600">
                        {latestReading.melanin_index?.toFixed(1)}
                      </div>
                      <div className="text-xs text-gray-600">Melanin Index</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-indigo-600">
                        {latestReading.custom_biomarker_index?.toFixed(1)}
                      </div>
                      <div className="text-xs text-gray-600">Custom Index</div>
                    </div>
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
                          <span className="text-sm font-medium text-gray-600">Hb:</span>
                          <span className="ml-1 text-red-600 font-bold">
                            {reading.hemoglobin?.toFixed(1)} g/dL
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">HbA1c:</span>
                          <span className="ml-1 text-blue-600 font-bold">
                            {reading.hba1c?.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">STPI:</span>
                          <span className="ml-1 text-purple-600 font-bold">
                            {reading.stpi_score?.toFixed(2)}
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

export default AdvancedBiomarkersPanel;
