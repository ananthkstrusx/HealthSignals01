
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { HistoricalBiomarkerTrendsChart } from './charts/HistoricalBiomarkerTrendsChart';
import { ResearchBiomarkerTrendsChart } from './charts/ResearchBiomarkerTrendsChart';
import { RESEARCH_BIOMARKER_REFERENCES } from '@/types/researchBiomarkers';

interface BiomarkerTrendsProps {
  readings: any[];
  referenceRanges: Record<string, any>;
}

export const BiomarkerTrends: React.FC<BiomarkerTrendsProps> = ({ 
  readings, 
  referenceRanges 
}) => {
  const [selectedBiomarker, setSelectedBiomarker] = useState('hemoglobin');
  const [selectedResearchBiomarker, setSelectedResearchBiomarker] = useState('hdcrp_inflammation');

  const biomarkerFields = [
    { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL' },
    { key: 'hbA1c', label: 'HbA1c', unit: '%' },
    { key: 'total_cholesterol', label: 'Total Cholesterol', unit: 'mg/dL' },
    { key: 'blood_glucose', label: 'Blood Glucose', unit: 'mg/dL' },
    { key: 'bilirubin', label: 'Bilirubin', unit: 'mg/dL' },
    { key: 'stpi', label: 'STPI Score', unit: '' }
  ];

  const vitalsFields = [
    { key: 'heart_rate', label: 'Heart Rate', unit: 'bpm' },
    { key: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg' },
    { key: 'diastolic_bp', label: 'Diastolic BP', unit: 'mmHg' },
    { key: 'oxygen_saturation', label: 'SpO2', unit: '%' },
    { key: 'respiration_rate', label: 'Respiration Rate', unit: '/min' },
    { key: 'temperature', label: 'Temperature', unit: '°F' },
    { key: 'hrv', label: 'HRV', unit: 'ms' }
  ];

  // Get available research biomarkers from the data
  const availableResearchBiomarkers = Object.keys(RESEARCH_BIOMARKER_REFERENCES).filter(key => {
    return readings.some(reading => {
      const researchBiomarkers = reading.research_biomarkers || {};
      const value = researchBiomarkers[key];
      return value !== null && value !== undefined && value !== "" && !isNaN(Number(value));
    });
  });

  const multimodalFusion = availableResearchBiomarkers.filter(key => 
    RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'multimodal_fusion'
  );
  
  const compositeIndices = availableResearchBiomarkers.filter(key => 
    RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'composite_indices'
  );

  if (readings.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>📈 Biomarker Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500 text-center py-8">
            At least 2 readings are required to show trends. Complete more scans to see your biomarker progression over time.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>📈 Biomarker Trends Over Time</CardTitle>
          <p className="text-sm text-gray-600">
            Track your biomarker changes across {readings.length} readings
          </p>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="biomarkers" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="biomarkers">Core Biomarkers</TabsTrigger>
              <TabsTrigger value="vitals">Vitals</TabsTrigger>
              <TabsTrigger value="multimodal">Multimodal Fusion</TabsTrigger>
              <TabsTrigger value="composite">Composite Indices</TabsTrigger>
            </TabsList>
            
            <TabsContent value="biomarkers" className="space-y-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {biomarkerFields.map((field) => (
                  <Badge
                    key={field.key}
                    variant={selectedBiomarker === field.key ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedBiomarker(field.key)}
                  >
                    {field.label}
                  </Badge>
                ))}
              </div>
              <HistoricalBiomarkerTrendsChart 
                data={readings}
                biomarkerKey={selectedBiomarker}
                biomarkerFields={biomarkerFields}
              />
            </TabsContent>

            <TabsContent value="vitals" className="space-y-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {vitalsFields.map((field) => (
                  <Badge
                    key={field.key}
                    variant={selectedBiomarker === field.key ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => setSelectedBiomarker(field.key)}
                  >
                    {field.label}
                  </Badge>
                ))}
              </div>
              <HistoricalBiomarkerTrendsChart 
                data={readings}
                biomarkerKey={selectedBiomarker}
                biomarkerFields={vitalsFields}
              />
            </TabsContent>

            <TabsContent value="multimodal" className="space-y-4">
              {multimodalFusion.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {multimodalFusion.map((key) => (
                      <Badge
                        key={key}
                        variant={selectedResearchBiomarker === key ? "default" : "outline"}
                        className="cursor-pointer bg-blue-50 text-blue-700 border-blue-200"
                        onClick={() => setSelectedResearchBiomarker(key)}
                      >
                        {RESEARCH_BIOMARKER_REFERENCES[key]?.name}
                      </Badge>
                    ))}
                  </div>
                  <ResearchBiomarkerTrendsChart 
                    data={readings}
                    biomarkerKey={selectedResearchBiomarker}
                  />
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No multimodal fusion biomarkers available in your readings.</p>
                  <p className="text-sm mt-2">Complete more advanced scans to see these parameters.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="composite" className="space-y-4">
              {compositeIndices.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {compositeIndices.map((key) => (
                      <Badge
                        key={key}
                        variant={selectedResearchBiomarker === key ? "default" : "outline"}
                        className="cursor-pointer bg-green-50 text-green-700 border-green-200"
                        onClick={() => setSelectedResearchBiomarker(key)}
                      >
                        {RESEARCH_BIOMARKER_REFERENCES[key]?.name}
                      </Badge>
                    ))}
                  </div>
                  <ResearchBiomarkerTrendsChart 
                    data={readings}
                    biomarkerKey={selectedResearchBiomarker}
                  />
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No composite indices available in your readings.</p>
                  <p className="text-sm mt-2">Complete more advanced scans to see these parameters.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
