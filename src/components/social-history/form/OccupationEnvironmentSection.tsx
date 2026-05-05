
import React from 'react';
import DropdownField from './DropdownField';
import { SocialHistorySubcategory } from '../data-models';

interface OccupationEnvironmentSectionProps {
  subcategory: SocialHistorySubcategory;
  stressLevel: string;
  environmentalConditions: string[];
  onStressLevelChange: (value: string) => void;
  onEnvironmentalConditionsChange: (value: string[]) => void;
  isSubmitting: boolean;
}

const OccupationEnvironmentSection: React.FC<OccupationEnvironmentSectionProps> = ({
  subcategory,
  stressLevel,
  environmentalConditions,
  onStressLevelChange,
  onEnvironmentalConditionsChange,
  isSubmitting
}) => {
  const stressLevelOptions = [
    { label: 'High', value: 'High' },
    { label: 'Moderate', value: 'Moderate' },
    { label: 'Low', value: 'Low' },
    { label: 'Psychological Stress', value: 'Psychological Stress' }
  ];

  const environmentalOptions = [
    { label: 'Chemical Exposure', value: 'chemical_exposure' },
    { label: 'Noise Pollution', value: 'noise_pollution' },
    { label: 'Air Quality - Poor', value: 'poor_air_quality' },
    { label: 'Air Quality - Good', value: 'good_air_quality' },
    { label: 'Temperature Extremes', value: 'temperature_extremes' },
    { label: 'Radiation Exposure', value: 'radiation_exposure' },
    { label: 'Dust/Particles', value: 'dust_particles' },
    { label: 'Ergonomic Issues', value: 'ergonomic_issues' },
    { label: 'Safety Hazards', value: 'safety_hazards' },
    { label: 'Biological Hazards', value: 'biological_hazards' },
    { label: 'Confined Spaces', value: 'confined_spaces' },
    { label: 'Heights/Falls Risk', value: 'heights_falls' },
    { label: 'Heavy Machinery', value: 'heavy_machinery' },
    { label: 'Electrical Hazards', value: 'electrical_hazards' },
    { label: 'Vibration', value: 'vibration' },
    { label: 'Poor Lighting', value: 'poor_lighting' },
    { label: 'Repetitive Motion', value: 'repetitive_motion' },
    { label: 'Physical Strain', value: 'physical_strain' }
  ];

  const handleEnvironmentalConditionToggle = (conditionValue: string) => {
    const newConditions = environmentalConditions.includes(conditionValue)
      ? environmentalConditions.filter(c => c !== conditionValue)
      : [...environmentalConditions, conditionValue];
    onEnvironmentalConditionsChange(newConditions);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Stress Level */}
        <DropdownField
          label="Stress Level"
          value={stressLevel}
          onChange={onStressLevelChange}
          disabled={isSubmitting}
          options={stressLevelOptions}
          placeholder="Select stress level"
        />
      </div>

      {/* Environmental Conditions */}
      <div className="space-y-2">
        <label className="block text-sm font-medium">Environmental Conditions</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto border rounded-md p-3">
          {environmentalOptions.map((option) => (
            <div key={option.value} className="flex items-center space-x-2">
              <input
                type="checkbox"
                id={option.value}
                checked={environmentalConditions.includes(option.value)}
                onChange={() => handleEnvironmentalConditionToggle(option.value)}
                disabled={isSubmitting}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label 
                htmlFor={option.value} 
                className="text-sm text-gray-700 cursor-pointer"
              >
                {option.label}
              </label>
            </div>
          ))}
        </div>
        {environmentalConditions.length > 0 && (
          <div className="text-xs text-gray-500">
            Selected: {environmentalConditions.length} condition(s)
          </div>
        )}
      </div>
    </div>
  );
};

export default OccupationEnvironmentSection;
