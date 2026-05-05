
import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import type { MenuPermission } from '@/hooks/rbac/useMenuPermissions';
import { UserRole } from '@/types/user';

interface PermissionTableProps {
  groupedPermissions: { category: string; items: MenuPermission[] }[];
  displayRoles: UserRole[];
  roleDisplayNames: Record<string, string>;
  hasPermission: (role: string, permissionId: string) => boolean;
  togglePermission: (role: string, permissionId: string) => void;
  canEditRole: (role: string) => boolean;
}

const PermissionTable: React.FC<PermissionTableProps> = ({
  groupedPermissions,
  displayRoles,
  roleDisplayNames,
  hasPermission,
  togglePermission,
  canEditRole,
}) => {
  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'super_user': return 'destructive';
      case 'org_admin': return 'default';
      case 'physician': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <div className="space-y-4">
      {/* Scrollable container with sticky header */}
      <div className="max-h-[600px] overflow-y-auto overflow-x-auto border rounded-lg">
        {/* Sticky Header Row */}
        <div className="sticky top-0 z-10 bg-background">
          <Card className="bg-muted/50 rounded-none border-x-0 border-t-0 shadow-sm">
            <CardContent className="p-4">
              <div className="grid gap-2 items-center" style={{ gridTemplateColumns: `minmax(200px, 2fr) repeat(${displayRoles.length}, minmax(80px, 1fr))` }}>
                <div className="font-semibold text-sm">Module / Sub-Menu</div>
                {displayRoles.map(role => (
                  <div key={role} className="text-center">
                    <Badge variant={getRoleBadgeVariant(role)} className="text-[10px] px-1.5">
                      {roleDisplayNames[role] || role}
                    </Badge>
                    {!canEditRole(role) && (
                      <Lock className="h-3 w-3 mx-auto mt-1 text-muted-foreground" />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Grouped Permission Rows */}
        <div className="p-2 space-y-1">
          {groupedPermissions.map(group => (
            <div key={group.category} className="space-y-1">
              {/* Category Header */}
              <div className="px-4 py-2 bg-primary/10 rounded-md">
                <span className="font-semibold text-sm text-primary">{group.category}</span>
                <span className="text-xs text-muted-foreground ml-2">({group.items.length} items)</span>
              </div>

              {/* Permission Rows */}
              {group.items.map(perm => (
                <Card key={perm.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-3">
                    <div className="grid gap-2 items-center" style={{ gridTemplateColumns: `minmax(200px, 2fr) repeat(${displayRoles.length}, minmax(80px, 1fr))` }}>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">{perm.name}</span>
                      </div>
                      {displayRoles.map(role => {
                        const editable = canEditRole(role);
                        const checked = hasPermission(role, perm.id);
                        return (
                          <div key={role} className="flex justify-center">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => {
                                if (editable) togglePermission(role, perm.id);
                              }}
                              disabled={!editable}
                              className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Role Legend */}
      <Card className="bg-blue-50">
        <CardContent className="p-4">
          <h3 className="font-medium mb-3">Role Descriptions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div><strong>Super User:</strong> Complete access to all features including admin settings</div>
            <div><strong>Org Admin:</strong> Access to organization management and user management</div>
            <div><strong>Physician:</strong> Access to patient data, clinical information, and medical records</div>
            <div><strong>Nurse:</strong> Limited access to patient data and clinical information</div>
            <div><strong>PA Admin:</strong> Administrative assistant level access to patient data</div>
            <div><strong>Patient:</strong> Access only to their own health data and consent management</div>
            <div><strong>Senior:</strong> Senior patient access to health monitoring and care hub</div>
            <div><strong>Family Member:</strong> View access to monitor family member health data</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PermissionTable;
