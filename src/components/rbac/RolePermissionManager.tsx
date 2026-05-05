
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMenuPermissions } from '@/hooks/rbac/useMenuPermissions';
import PermissionTable from './permission-manager/PermissionTable';
import AccessControlInfo from './permission-manager/AccessControlInfo';
import { UserRole } from '@/types/user';

export const RolePermissionManager: React.FC = () => {
  const { user, hasRole } = useAuth();
  
  // Determine current user's effective role for edit privileges
  const currentUserRole: UserRole = hasRole('super_user' as UserRole)
    ? 'super_user'
    : hasRole('org_admin' as UserRole)
      ? 'org_admin'
      : 'patient'; // fallback – read-only

  const {
    groupedPermissions,
    roleAssignments,
    hasMenuPermission,
    toggleMenuPermission,
    canEditRole,
    savePermissions,
    saving,
    displayRoles,
    roleDisplayNames,
  } = useMenuPermissions(currentUserRole);

  const totalPermissions = groupedPermissions.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <ShieldCheck className="mr-2 h-5 w-5 text-green-600" />
                Role-Based Access Control
              </CardTitle>
              <CardDescription>
                Manage which roles have access to each sidebar module and sub-menu.
                Permissions are derived from the sidebar menu structure and stay in sync automatically.
                {currentUserRole === 'super_user' && (
                  <span className="ml-2 text-green-600 font-medium">• Full Edit Access</span>
                )}
                {currentUserRole === 'org_admin' && (
                  <span className="ml-2 text-blue-600 font-medium">• Org Admin (cannot modify Super User)</span>
                )}
                {currentUserRole !== 'super_user' && currentUserRole !== 'org_admin' && (
                  <span className="ml-2 text-yellow-600 font-medium">• View Only</span>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <PermissionTable
            groupedPermissions={groupedPermissions}
            displayRoles={displayRoles}
            roleDisplayNames={roleDisplayNames}
            hasPermission={hasMenuPermission}
            togglePermission={toggleMenuPermission}
            canEditRole={canEditRole}
          />
        </CardContent>
        <CardFooter className="flex justify-between">
          <div className="text-sm text-muted-foreground">
            {totalPermissions} modules • {roleAssignments.length} role assignments
          </div>
          <Button
            onClick={savePermissions}
            disabled={saving || (currentUserRole !== 'super_user' && currentUserRole !== 'org_admin')}
            className="flex items-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Permissions
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <AccessControlInfo />
    </div>
  );
};
