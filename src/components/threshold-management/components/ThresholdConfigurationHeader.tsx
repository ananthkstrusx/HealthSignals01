
import React from 'react';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Settings } from 'lucide-react';

interface ThresholdConfigurationHeaderProps {
  isHealthProvider: boolean;
  onCreateThreshold: () => void;
}

const ThresholdConfigurationHeader: React.FC<ThresholdConfigurationHeaderProps> = ({
  isHealthProvider,
  onCreateThreshold
}) => {
  return (
    <CardHeader className="pb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="h-6 w-6 text-blue-600" />
          <div>
            <CardTitle className="text-xl">
              {isHealthProvider ? 'Medical Threshold Management' : 'My Health Thresholds'}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {isHealthProvider 
                ? 'Set personalized thresholds for patients based on age, gender, and medical conditions'
                : 'View the personalized health thresholds set by your healthcare providers'
              }
            </p>
          </div>
        </div>
        {isHealthProvider && (
          <Button onClick={onCreateThreshold} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Set New Threshold
          </Button>
        )}
      </div>
    </CardHeader>
  );
};

export default ThresholdConfigurationHeader;
