
import React from 'react';
import { Settings, Heart } from 'lucide-react';

interface EmptyThresholdsStateProps {
  isHealthProvider: boolean;
}

const EmptyThresholdsState: React.FC<EmptyThresholdsStateProps> = ({ isHealthProvider }) => {
  return (
    <div className="text-center py-12">
      {isHealthProvider ? (
        <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      ) : (
        <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
      )}
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {isHealthProvider ? 'No Medical Thresholds Set' : 'No Health Thresholds Available'}
      </h3>
      <p className="text-gray-500 max-w-md mx-auto">
        {isHealthProvider 
          ? 'Start by creating personalized medical thresholds for your patients based on their individual health profiles.'
          : 'Your healthcare provider hasn\'t set any personalized thresholds yet. Contact your care team if you have questions.'
        }
      </p>
    </div>
  );
};

export default EmptyThresholdsState;
