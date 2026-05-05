/**
 * React Hook for Circadian Adjustment
 * Provides easy integration of circadian adjustments in components
 */

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import {
  adjustBiomarkersForCircadianRhythm,
  hasCompleteLocationData,
  BiomarkerData,
  CircadianAdjustmentResult,
} from '@/services/vitalfusion/circadian';

export function useCircadianAdjustment() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [hasLocationData, setHasLocationData] = useState<boolean | null>(null);

  /**
   * Check if user has complete location data
   */
  const checkLocationData = useCallback(async () => {
    if (!user) return false;

    try {
      const hasData = await hasCompleteLocationData(user.id);
      setHasLocationData(hasData);
      return hasData;
    } catch (error) {
      console.error('Error checking location data:', error);
      return false;
    }
  }, [user]);

  /**
   * Apply circadian adjustment to biomarkers
   */
  const adjustBiomarkers = useCallback(
    async (
      biomarkers: BiomarkerData,
      timestamp: Date = new Date()
    ): Promise<CircadianAdjustmentResult | null> => {
      if (!user) {
        toast({
          title: 'Error',
          description: 'You must be logged in to apply circadian adjustments',
          variant: 'destructive',
        });
        return null;
      }

      setIsAdjusting(true);

      try {
        // Check if location data is complete
        const hasData = await checkLocationData();
        
        if (!hasData) {
          toast({
            title: 'Location Data Required',
            description: 'Please complete your location information (City, State, Country, Timezone) in Profile Settings to enable circadian adjustments.',
            variant: 'destructive',
          });
          return null;
        }

        // Apply adjustment
        const result = await adjustBiomarkersForCircadianRhythm(
          user.id,
          biomarkers,
          timestamp
        );

        if (!result) {
          toast({
            title: 'Adjustment Failed',
            description: 'Could not apply circadian adjustment. Please check your location data.',
            variant: 'destructive',
          });
          return null;
        }

        // Success
        toast({
          title: 'Circadian Adjustment Applied',
          description: `Biomarkers adjusted for ${result.metadata.timeOfDay} (${result.metadata.daylightHours.toFixed(1)}h daylight)`,
        });

        return result;
      } catch (error) {
        console.error('Error applying circadian adjustment:', error);
        toast({
          title: 'Error',
          description: 'An error occurred while applying circadian adjustment',
          variant: 'destructive',
        });
        return null;
      } finally {
        setIsAdjusting(false);
      }
    },
    [user, toast, checkLocationData]
  );

  return {
    adjustBiomarkers,
    checkLocationData,
    isAdjusting,
    hasLocationData,
  };
}
