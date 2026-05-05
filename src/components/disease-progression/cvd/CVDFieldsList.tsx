
import React from 'react';
import { FieldAvailability } from '@/hooks/disease-progression/types';

interface CVDFieldsListProps {
  mandatoryFields: FieldAvailability[];
  optionalFields: FieldAvailability[];
}

const CVDFieldsList: React.FC<CVDFieldsListProps> = ({ mandatoryFields, optionalFields }) => {
  const totalMandatoryFields = mandatoryFields.length;
  const availableMandatoryFields = mandatoryFields.filter(field => field.available).length;
  const mandatoryFieldsPercentage = totalMandatoryFields > 0 
    ? Math.round((availableMandatoryFields / totalMandatoryFields) * 100) 
    : 0;

  const totalOptionalFields = optionalFields.length;
  const availableOptionalFields = optionalFields.filter(field => field.available).length;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium">Mandatory Fields</h3>
        <p className="text-sm text-muted-foreground">
          {availableMandatoryFields} of {totalMandatoryFields} fields available ({mandatoryFieldsPercentage}%)
        </p>
        <ul className="mt-2 space-y-1">
          {mandatoryFields.map((field, index) => (
            <li key={index} className="text-sm flex items-center">
              <span className={`w-4 h-4 mr-2 rounded-full ${field.available ? 'bg-green-500' : 'bg-red-500'}`}></span>
              {field.name}
            </li>
          ))}
        </ul>
      </div>
      
      <div>
        <h3 className="text-lg font-medium">Optional Fields</h3>
        <p className="text-sm text-muted-foreground">
          {availableOptionalFields} of {totalOptionalFields} fields available
        </p>
        <ul className="mt-2 space-y-1">
          {optionalFields.map((field, index) => (
            <li key={index} className="text-sm flex items-center">
              <span className={`w-4 h-4 mr-2 rounded-full ${field.available ? 'bg-green-500' : 'bg-gray-300'}`}></span>
              {field.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CVDFieldsList;
