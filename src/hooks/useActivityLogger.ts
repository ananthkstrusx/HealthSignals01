
import { useCallback } from 'react';
import { logActivity, ActivityType } from '@/services/activityService';

export const useActivityLogger = () => {
  const log = useCallback(async (
    activityType: ActivityType,
    description: string,
    metadata: Record<string, any> = {}
  ): Promise<boolean> => {
    return await logActivity(activityType, description, metadata);
  }, []);

  return { log };
};
