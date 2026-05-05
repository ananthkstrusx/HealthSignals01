
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import CreateThresholdDialog from './CreateThresholdDialog';
import ThresholdsList from './ThresholdsList';
import ThresholdConfigurationHeader from './components/ThresholdConfigurationHeader';
import ThresholdInfoCards from './components/ThresholdInfoCards';
import { useThresholdPermissions } from './components/ThresholdPermissions';
import { useThresholds } from '@/hooks/useThresholds';

const ThresholdConfigurationTab: React.FC = () => {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const { thresholds, loading, refetch } = useThresholds();
  const { isHealthProvider, isPatient, canCreateThresholds } = useThresholdPermissions();

  const handleThresholdCreated = () => {
    setShowCreateDialog(false);
    refetch();
  };

  console.log('Threshold permissions:', { isHealthProvider, isPatient, canCreateThresholds });
  console.log('Show create dialog state:', showCreateDialog);

  return (
    <div className="space-y-6">
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <ThresholdConfigurationHeader
          isHealthProvider={isHealthProvider}
          onCreateThreshold={() => {
            console.log('Setting showCreateDialog to true');
            setShowCreateDialog(true);
          }}
        />
        <CardContent>
          <ThresholdInfoCards
            isHealthProvider={isHealthProvider}
            isPatient={isPatient}
          />
          
          <ThresholdsList 
            thresholds={thresholds} 
            loading={loading} 
            onUpdate={refetch}
          />
        </CardContent>
      </Card>

      {canCreateThresholds && (
        <CreateThresholdDialog
          open={showCreateDialog}
          onClose={() => {
            console.log('Closing create threshold dialog');
            setShowCreateDialog(false);
          }}
          onSuccess={handleThresholdCreated}
        />
      )}
    </div>
  );
};

export default ThresholdConfigurationTab;
