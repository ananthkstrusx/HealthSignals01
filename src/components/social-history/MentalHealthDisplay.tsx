
import React from 'react';
import { SocialHistoryEntry } from './data-models';
import { getMentalHealthDisplayValue } from './MentalHealthUtils';

export interface MentalHealthDisplayProps {
  entry: SocialHistoryEntry;
}

const MentalHealthDisplay: React.FC<MentalHealthDisplayProps> = ({ entry }) => {
  return (
    <div className="flex flex-col">
      <div className="flex items-center">
        {getMentalHealthDisplayValue(entry)}
      </div>
      {entry.details && (
        <p className="text-sm text-gray-600 mt-1">{entry.details}</p>
      )}
    </div>
  );
};

export default MentalHealthDisplay;
