
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface AreaDetailsFormProps {
  lesionCount: number;
  onLesionCountChange: (count: number) => void;
  areaSize: string;
  onAreaSizeChange: (size: string) => void;
  areaDescription: string;
  onAreaDescriptionChange: (description: string) => void;
}

export const AreaDetailsForm: React.FC<AreaDetailsFormProps> = ({
  lesionCount,
  onLesionCountChange,
  areaSize,
  onAreaSizeChange,
  areaDescription,
  onAreaDescriptionChange
}) => {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Number of Lesions/Areas</Label>
          <Input
            type="number"
            min="1"
            value={lesionCount}
            onChange={(e) => onLesionCountChange(parseInt(e.target.value) || 1)}
          />
        </div>

        <div className="space-y-2">
          <Label>Estimated Size (cm²)</Label>
          <Input
            type="number"
            step="0.1"
            placeholder="e.g., 2.5"
            value={areaSize}
            onChange={(e) => onAreaSizeChange(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Area Description</Label>
        <Textarea
          placeholder="Describe the skin area, any visible symptoms, changes, or concerns..."
          value={areaDescription}
          onChange={(e) => onAreaDescriptionChange(e.target.value)}
          rows={3}
        />
      </div>
    </>
  );
};
