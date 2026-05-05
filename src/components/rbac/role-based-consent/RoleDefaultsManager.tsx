
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Settings, Shield } from 'lucide-react';
import { ApplicationPage, RoleBasedDefault } from '@/hooks/useRoleBasedConsents';

interface RoleDefaultsManagerProps {
  applicationPages: ApplicationPage[];
  roleDefaults: RoleBasedDefault[];
  pagesByCategory: Record<string, ApplicationPage[]>;
  onUpdateRoleDefault: (role: string, pageKey: string, defaultGranted: boolean) => void;
}

const AVAILABLE_ROLES = ['physician', 'nurse', 'pa_admin', 'org_admin'];

export const RoleDefaultsManager: React.FC<RoleDefaultsManagerProps> = ({
  applicationPages,
  roleDefaults,
  pagesByCategory,
  onUpdateRoleDefault,
}) => {
  const getRoleDefault = (role: string, pageKey: string): boolean => {
    const roleDefault = roleDefaults.find(
      rd => rd.role === role && rd.page_key === pageKey
    );
    return roleDefault?.default_granted || false;
  };

  const getRolePermissionCount = (role: string): { granted: number; total: number } => {
    const granted = applicationPages.filter(page => getRoleDefault(role, page.page_key)).length;
    return { granted, total: applicationPages.length };
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configure Role-Based Defaults
          </CardTitle>
          <CardDescription>
            Set default permissions for each role. These will be applied when initializing consent for new team members.
          </CardDescription>
        </CardHeader>
      </Card>

      {AVAILABLE_ROLES.map(role => {
        const permissionCount = getRolePermissionCount(role);
        return (
          <Card key={role}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="h-4 w-4" />
                    {role.charAt(0).toUpperCase() + role.slice(1).replace('_', ' ')}
                  </CardTitle>
                  <CardDescription>
                    Configure default permissions for {role} role
                  </CardDescription>
                </div>
                <Badge variant="outline">
                  {permissionCount.granted}/{permissionCount.total} permissions
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(pagesByCategory).map(([category, pages]) => (
                  <div key={category}>
                    <h4 className="font-medium mb-2 text-sm text-muted-foreground">
                      {category}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {pages.map(page => (
                        <div key={page.page_key} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{page.page_name}</p>
                            <p className="text-xs text-muted-foreground">{page.page_description}</p>
                          </div>
                          <Switch
                            checked={getRoleDefault(role, page.page_key)}
                            onCheckedChange={(checked) => 
                              onUpdateRoleDefault(role, page.page_key, checked)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
