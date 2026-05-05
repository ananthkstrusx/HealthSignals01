
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ResearchBiomarkerTrendsChart } from './charts/ResearchBiomarkerTrendsChart';
import { RESEARCH_BIOMARKER_REFERENCES } from '@/types/researchBiomarkers';
import { ChevronDown, ChevronUp, TrendingUp, Activity, Info, Calendar } from 'lucide-react';

interface ResearchBiomarkersHistoryTabProps {
  readings: any[];
}

export const ResearchBiomarkersHistoryTab: React.FC<ResearchBiomarkersHistoryTabProps> = ({ 
  readings 
}) => {
  const [expandedReadings, setExpandedReadings] = useState<Set<string>>(new Set());
  const [selectedBiomarker, setSelectedBiomarker] = useState<string | null>(null);

  const toggleReadingExpansion = (readingId: string) => {
    const newExpanded = new Set(expandedReadings);
    if (newExpanded.has(readingId)) {
      newExpanded.delete(readingId);
    } else {
      newExpanded.add(readingId);
    }
    setExpandedReadings(newExpanded);
  };

  const getValueStatus = (value: number, key: string) => {
    const ref = RESEARCH_BIOMARKER_REFERENCES[key];
    if (!ref) return 'normal';
    
    if (value < ref.normalRange.min) return 'low';
    if (value > ref.normalRange.max) return 'high';
    return 'normal';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  // Filter readings that have research biomarkers
  const readingsWithResearchBiomarkers = readings.filter(reading => {
    const researchBiomarkers = reading.research_biomarkers || reading.researchBiomarkers || {};
    // Check if there are any non-null values
    return Object.values(researchBiomarkers).some(value => 
      value !== null && value !== undefined && value !== ""
    );
  });

  // Get all unique research biomarkers for chart selection - include all from reference
  const availableBiomarkers = Object.keys(RESEARCH_BIOMARKER_REFERENCES).filter(key => {
    return readingsWithResearchBiomarkers.some(reading => {
      const researchBiomarkers = reading.research_biomarkers || reading.researchBiomarkers || {};
      const value = researchBiomarkers[key];
      return value !== null && value !== undefined && value !== "" && !isNaN(Number(value));
    });
  });

  const renderBiomarkerValue = (key: string, value: number | null | undefined) => {
    const ref = RESEARCH_BIOMARKER_REFERENCES[key];
    if (!ref) return null;
    
    // Handle null/undefined values
    if (value === null || value === undefined || isNaN(Number(value))) {
      return (
        <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex-1">
            <div className="font-medium text-sm">{ref.name}</div>
            <div className="text-xs text-gray-500">{ref.description}</div>
          </div>
          <div className="text-right">
            <div className="font-bold text-lg text-gray-400">N/A</div>
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-gray-500 bg-gray-100">
              <span>Not Available</span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Range: {ref.normalRange.min} - {ref.normalRange.max}
            </div>
          </div>
        </div>
      );
    }
    
    const numericValue = Number(value);
    const status = getValueStatus(numericValue, key);
    const statusColor = getStatusColor(status);
    
    return (
      <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex-1">
          <div className="font-medium text-sm">{ref.name}</div>
          <div className="text-xs text-gray-500">{ref.description}</div>
        </div>
        <div className="text-right">
          <div className="font-bold text-lg">{numericValue.toFixed(2)} {ref.unit}</div>
          <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs ${statusColor}`}>
            <span className="capitalize">{status}</span>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Range: {ref.normalRange.min} - {ref.normalRange.max}
          </div>
        </div>
      </div>
    );
  };

  if (readingsWithResearchBiomarkers.length === 0) {
    return (
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-6 text-center">
          <Info className="h-8 w-8 text-blue-600 mx-auto mb-3" />
          <h3 className="font-semibold text-blue-900 mb-2">No Research Biomarkers History</h3>
          <p className="text-sm text-blue-700">
            Research biomarkers are generated during advanced scans. Complete more scans to build your history.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6 text-purple-600" />
              <div>
                <h3 className="font-semibold text-purple-900">Research Biomarkers History</h3>
                <p className="text-sm text-purple-700">
                  {readingsWithResearchBiomarkers.length} scans with research biomarkers
                </p>
              </div>
            </div>
            <Badge variant="outline" className="bg-purple-100 text-purple-800">
              {availableBiomarkers.length} Parameters Available
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Trends Chart Section */}
      {availableBiomarkers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Trends Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Select Biomarker:</label>
              <select 
                value={selectedBiomarker || ''} 
                onChange={(e) => setSelectedBiomarker(e.target.value)}
                className="w-full p-2 border rounded-md"
              >
                <option value="">Choose a biomarker to view trends</option>
                {availableBiomarkers.map(key => (
                  <option key={key} value={key}>
                    {RESEARCH_BIOMARKER_REFERENCES[key]?.name || key}
                  </option>
                ))}
              </select>
            </div>
            
            {selectedBiomarker && (
              <div className="mt-4">
                <ResearchBiomarkerTrendsChart 
                  data={readingsWithResearchBiomarkers} 
                  biomarkerKey={selectedBiomarker} 
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Historical Readings List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Historical Readings
        </h3>
        
        {readingsWithResearchBiomarkers.map((reading, index) => {
          const readingId = reading.id || `reading-${index}`;
          const isExpanded = expandedReadings.has(readingId);
          const researchBiomarkers = reading.research_biomarkers || reading.researchBiomarkers || {};
          const scanDate = new Date(reading.scan_date || reading.created_at).toLocaleDateString();
          
          // Categorize biomarkers - show all from references, including null values
          const multimodalFusion = Object.keys(RESEARCH_BIOMARKER_REFERENCES)
            .filter(key => RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'multimodal_fusion')
            .map(key => [key, researchBiomarkers[key]]);
          
          const compositeIndices = Object.keys(RESEARCH_BIOMARKER_REFERENCES)
            .filter(key => RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'composite_indices')
            .map(key => [key, researchBiomarkers[key]]);
          
          // Count non-null biomarkers for display
          const nonNullBiomarkers = Object.entries(researchBiomarkers).filter(([key, value]) => 
            value !== null && value !== undefined && value !== "" && !isNaN(Number(value))
          ).length;
          
          return (
            <Card key={readingId} className="border-l-4 border-l-purple-400">
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{scanDate}</CardTitle>
                        <p className="text-sm text-gray-600 mt-1">
                          {nonNullBiomarkers} research biomarkers available (of {Object.keys(RESEARCH_BIOMARKER_REFERENCES).length} total)
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleReadingExpansion(readingId)}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                </CollapsibleTrigger>
                
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    {/* Multimodal Fusion Parameters */}
                    {multimodalFusion.length > 0 && (
                      <div className="mb-6">
                        <div className="flex items-center gap-2 mb-3">
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            Multimodal Fusion
                          </Badge>
                          <span className="text-sm text-gray-600">
                            {multimodalFusion.length} parameters
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {multimodalFusion.map(([key, value]) => 
                            renderBiomarkerValue(key, value as number | null | undefined)
                          )}
                        </div>
                      </div>
                    )}

                    {/* Composite Indices */}
                    {compositeIndices.length > 0 && (
                      <div className="mb-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Composite Indices
                          </Badge>
                          <span className="text-sm text-gray-600">
                            {compositeIndices.length} indices
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {compositeIndices.map(([key, value]) => 
                            renderBiomarkerValue(key, value as number | null | undefined)
                          )}
                        </div>
                      </div>
                    )}

                    {/* Scan Metadata */}
                    <div className="text-xs text-gray-500 border-t pt-3 mt-4">
                      <div className="flex items-center justify-between">
                        <span>Scan ID: {readingId}</span>
                        <span>Confidence: {reading.confidence_score || 'N/A'}%</span>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
