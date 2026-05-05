
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, Info } from 'lucide-react';
import { BodyRegionSelector } from './body-area/BodyRegionSelector';
import { BodyMapClickable } from './body-area/BodyMapClickable';
import { AreaDetailsForm } from './body-area/AreaDetailsForm';

interface BodyAreaSelectorProps {
  onAreaSelected: (areaData: {
    body_region: string;
    specific_area: string;
    coordinates?: { x: number; y: number };
    area_description?: string;
    lesion_count?: number;
    area_size_cm2?: number;
  }) => void;
  selectedArea?: {
    body_region: string;
    specific_area: string;
    coordinates?: { x: number; y: number };
  } | null;
}

export const BodyAreaSelector: React.FC<BodyAreaSelectorProps> = ({
  onAreaSelected,
  selectedArea
}) => {
  const [selectedRegion, setSelectedRegion] = useState<string>(selectedArea?.body_region || '');
  const [selectedSpecificArea, setSelectedSpecificArea] = useState<string>(selectedArea?.specific_area || '');
  const [areaDescription, setAreaDescription] = useState<string>('');
  const [lesionCount, setLesionCount] = useState<number>(1);
  const [areaSize, setAreaSize] = useState<string>('');
  const [coordinates, setCoordinates] = useState<{ x: number; y: number } | undefined>(selectedArea?.coordinates);

  const handleSubmit = () => {
    if (!selectedRegion || !selectedSpecificArea) return;

    const areaData = {
      body_region: selectedRegion,
      specific_area: selectedSpecificArea,
      coordinates,
      area_description: areaDescription || undefined,
      lesion_count: lesionCount,
      area_size_cm2: areaSize ? parseFloat(areaSize) : undefined,
    };

    onAreaSelected(areaData);
  };

  const isFormValid = selectedRegion && selectedSpecificArea;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5 text-blue-600" />
          Body Area Selection
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <BodyMapClickable 
          coordinates={coordinates}
          onMapClick={setCoordinates}
        />

        <BodyRegionSelector
          selectedRegion={selectedRegion}
          onRegionChange={setSelectedRegion}
          selectedSpecificArea={selectedSpecificArea}
          onSpecificAreaChange={setSelectedSpecificArea}
        />

        <AreaDetailsForm
          lesionCount={lesionCount}
          onLesionCountChange={setLesionCount}
          areaSize={areaSize}
          onAreaSizeChange={setAreaSize}
          areaDescription={areaDescription}
          onAreaDescriptionChange={setAreaDescription}
        />

        {selectedRegion && selectedSpecificArea && (
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">Selected Area</p>
                <p className="text-sm text-blue-700">
                  {selectedRegion.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} - {' '}
                  {selectedSpecificArea.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </p>
                {coordinates && (
                  <p className="text-xs text-blue-600 mt-1">
                    Map coordinates: {coordinates.x}%, {coordinates.y}%
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <Button 
          onClick={handleSubmit}
          disabled={!isFormValid}
          className="w-full"
        >
          Confirm Body Area Selection
        </Button>
      </CardContent>
    </Card>
  );
};
