/**
 * Hook to validate TypeScript roles against database roles
 * This helps ensure the frontend types stay synchronized with the database
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getAllRoles, UserRole } from '@/types/roles';

interface RoleSyncStatus {
  isLoading: boolean;
  isSync: boolean;
  frontendRoles: UserRole[];
  databaseRoles: string[];
  missingInFrontend: string[];
  missingInDatabase: string[];
  lastChecked: Date | null;
}

/**
 * Hook that validates TypeScript role types against database enum values
 * Use in development/admin tools to ensure type safety
 */
export function useRoleSyncValidator() {
  const [syncStatus, setSyncStatus] = useState<RoleSyncStatus>({
    isLoading: true,
    isSync: true,
    frontendRoles: getAllRoles(),
    databaseRoles: [],
    missingInFrontend: [],
    missingInDatabase: [],
    lastChecked: null
  });

  const checkSync = async () => {
    setSyncStatus(prev => ({ ...prev, isLoading: true }));

    try {
      const { data: dbRoles, error } = await supabase.rpc('get_valid_roles');

      if (error) {
        console.error('Error fetching database roles:', error);
        setSyncStatus(prev => ({ 
          ...prev, 
          isLoading: false,
          lastChecked: new Date()
        }));
        return;
      }

      const frontendRoles = getAllRoles();
      const databaseRoles = dbRoles || [];

      // Find roles in database but not in frontend types
      const missingInFrontend = databaseRoles.filter(
        (dbRole: string) => !frontendRoles.includes(dbRole as UserRole)
      );

      // Find roles in frontend types but not in database
      const missingInDatabase = frontendRoles.filter(
        (feRole) => !databaseRoles.includes(feRole)
      );

      const isSync = missingInFrontend.length === 0 && missingInDatabase.length === 0;

      setSyncStatus({
        isLoading: false,
        isSync,
        frontendRoles,
        databaseRoles,
        missingInFrontend,
        missingInDatabase,
        lastChecked: new Date()
      });

      // Log warnings if out of sync
      if (!isSync) {
        console.warn('⚠️ Role types out of sync with database!');
        if (missingInFrontend.length > 0) {
          console.warn('Roles in database but missing in TypeScript:', missingInFrontend);
        }
        if (missingInDatabase.length > 0) {
          console.warn('Roles in TypeScript but missing in database:', missingInDatabase);
        }
      }
    } catch (error) {
      console.error('Error checking role sync:', error);
      setSyncStatus(prev => ({ 
        ...prev, 
        isLoading: false,
        lastChecked: new Date()
      }));
    }
  };

  useEffect(() => {
    checkSync();
  }, []);

  return {
    ...syncStatus,
    recheck: checkSync
  };
}
