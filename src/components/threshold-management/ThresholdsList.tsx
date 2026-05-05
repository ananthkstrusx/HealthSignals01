
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useThresholds } from '@/hooks/useThresholds';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import ThresholdCard from './components/ThresholdCard';
import EmptyThresholdsState from './components/EmptyThresholdsState';
import ThresholdLoadingState from './components/ThresholdLoadingState';
import { ThresholdsListProps } from './components/types';

const ThresholdsList: React.FC<ThresholdsListProps> = ({ thresholds, loading, onUpdate }) => {
  const { user } = useAuth();
  const { deleteThreshold } = useThresholds();
  const { isMedicalProvider, isAdmin } = useSecurePermissions(user?.id);
  
  // SECURITY FIX: Use database-validated roles
  const isHealthProvider = isMedicalProvider() || isAdmin();

  const handleDelete = async (thresholdId: string) => {
    const success = await deleteThreshold(thresholdId);
    if (success) {
      onUpdate();
    }
  };

  if (loading) {
    return <ThresholdLoadingState />;
  }

  if (thresholds.length === 0) {
    return <EmptyThresholdsState isHealthProvider={isHealthProvider} />;
  }

  return (
    <div className="space-y-4">
      {thresholds.map((threshold) => (
        <ThresholdCard 
          key={threshold.id} 
          threshold={threshold} 
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
};

export default ThresholdsList;
