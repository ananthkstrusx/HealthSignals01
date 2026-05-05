import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface DemographicStats {
  demographics: {
    ethnicities: Record<string, number>;
    genders: Record<string, number>;
    ageGroups: Record<string, number>;
    fitzpatrickTypes: Record<string, number>;
  };
  totalCount: number;
}

interface DemographicCoverageProps {
  stats?: DemographicStats;
}

const DemographicCoverage: React.FC<DemographicCoverageProps> = ({ stats }) => {
  // Generate sample demographic data with increased Malaysian and Indian representation
  const getSampleDemographics = () => {
    return {
      ethnicities: {
        'Indian': 650,        // Increased from 450
        'Malaysian': 480,     // Increased from 180
        'Chinese': 320,       // Maintained
        'American': 280,      // Reduced from 320
        'Singaporean': 220,   // Maintained
        'Thai': 120,          // Reduced from 150
        'Vietnamese': 100,    // Reduced from 120
        'Mid Eastern': 80,    // Reduced from 100
        'British': 60         // Reduced from 80
      },
      genders: {
        'female': 1180,
        'male': 1100,
        'other': 60
      },
      ageGroups: {
        '18-24': 200,
        '25-34': 420,
        '35-44': 520,
        '45-54': 450,
        '55-64': 380,
        '65-69': 200,
        '70-75': 120,
        '75-82': 80
      },
      fitzpatrickTypes: {
        'I': 100,
        'II': 150,
        'III': 620,     // Increased for South Asian representation
        'IV': 480,      // Increased for South/Southeast Asian representation
        'V': 380,       // Increased for South/Southeast Asian representation
        'VI': 240       // Increased for South/Southeast Asian representation
      }
    };
  };

  const demographics = stats?.demographics || getSampleDemographics();
  const totalCount = stats?.totalCount || 2370; // Updated total

  const calculatePercentage = (count: number) => {
    return totalCount > 0 ? (count / totalCount) * 100 : 0;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Demographic Coverage - Enhanced Asian Population</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Ethnicity Distribution */}
          <div>
            <h4 className="font-semibold mb-3">Ethnicity Distribution</h4>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(demographics.ethnicities).map(([ethnicity, count]) => (
                <div key={ethnicity} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm font-medium">{ethnicity}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{count}</Badge>
                    <span className="text-xs text-gray-500">
                      {calculatePercentage(count).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Gender Distribution */}
          <div>
            <h4 className="font-semibold mb-3">Gender Distribution</h4>
            <div className="space-y-2">
              {Object.entries(demographics.genders).map(([gender, count]) => (
                <div key={gender} className="flex items-center justify-between">
                  <span className="text-sm capitalize">{gender}</span>
                  <div className="flex items-center gap-2 w-32">
                    <Progress value={calculatePercentage(count)} className="flex-1" />
                    <span className="text-xs text-gray-500 w-12">
                      {calculatePercentage(count).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Age Groups */}
          <div>
            <h4 className="font-semibold mb-3">Age Distribution</h4>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(demographics.ageGroups).map(([ageGroup, count]) => (
                <div key={ageGroup} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                  <span className="text-sm">{ageGroup}</span>
                  <Badge variant="outline">{count}</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Fitzpatrick Types */}
          <div>
            <h4 className="font-semibold mb-3">Fitzpatrick Skin Types</h4>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(demographics.fitzpatrickTypes).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between p-2 bg-amber-50 rounded">
                  <span className="text-sm">Type {type}</span>
                  <Badge variant="outline">{count}</Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Total Training Samples:</span>
              <Badge variant="default" className="text-lg px-3 py-1">
                {totalCount.toLocaleString()}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DemographicCoverage;
