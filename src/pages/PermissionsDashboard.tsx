import React, { useState, useEffect } from 'react';
import { Shield, Users, Menu, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mainMenuItems, menuGroups } from '@/components/layout/sidebar/menuData';
import { getMenuBadgeConfig } from '@/components/layout/sidebar/utils/menuBadge';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

interface RoleCount {
  role: string;
  count: number;
}

const PermissionsDashboard: React.FC = () => {
  const [roleCounts, setRoleCounts] = useState<RoleCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchRoleCounts();
  }, []);

  const fetchRoleCounts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_roles')
        .select('role');

      if (error) throw error;

      // Count users per role
      const counts: { [key: string]: number } = {};
      data?.forEach(item => {
        counts[item.role] = (counts[item.role] || 0) + 1;
      });

      const roleCountsArray = Object.entries(counts).map(([role, count]) => ({
        role,
        count
      }));

      setRoleCounts(roleCountsArray);
    } catch (error) {
      console.error('Error fetching role counts:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  const getRoleLabel = (role: string): string => {
    const labels: { [key: string]: string } = {
      super_user: 'Super User',
      org_admin: 'Organization Admin',
      physician: 'Physician',
      nurse: 'Nurse',
      pa_admin: 'PA Admin',
      patient: 'Patient',
      trial_user: 'Trial User',
      government: 'Government',
      ngo: 'NGO',
      ml_researcher: 'ML Researcher'
    };
    return labels[role] || role;
  };

  const getRoleCount = (role: string): number => {
    return roleCounts.find(r => r.role === role)?.count || 0;
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 sm:w-8 sm:h-8 text-primary flex-shrink-0" />
            <span className="truncate">Permissions Dashboard</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Overview of menu access permissions based on user roles
          </p>
        </div>
      </div>

      {/* Role Summary Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium">Total Menu Items</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold">{mainMenuItems.length}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-1">Navigation items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium">Menu Groups</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold">{menuGroups.length}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-1">Service menus</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium">Active Roles</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold">{roleCounts.length}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-1">User roles</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Menu Items Permissions */}
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Menu className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            Main Menu Items
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Access permissions for primary navigation items
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
          <div className="space-y-3 sm:space-y-4">
            {mainMenuItems.map((item) => {
              const badgeConfig = getMenuBadgeConfig(item.roles);
              const Icon = item.icon;
              
              return (
                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-muted/50 transition-colors gap-3">
                  <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm sm:text-base truncate">{item.title}</h4>
                      <p className="text-xs sm:text-sm text-muted-foreground truncate">{item.path}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 sm:gap-4 ml-6 sm:ml-0">
                    {item.roles && item.roles.length > 0 ? (
                      <div className="flex flex-col items-start sm:items-end gap-1 sm:gap-2">
                        {badgeConfig && (
                          <Badge variant="secondary" className={`flex items-center gap-1 text-[10px] sm:text-xs ${badgeConfig.className}`}>
                            <badgeConfig.icon className={badgeConfig.iconClassName} />
                            <span>{badgeConfig.label}</span>
                          </Badge>
                        )}
                        <div className="flex flex-wrap gap-1 justify-start sm:justify-end">
                          {item.roles.slice(0, 2).map((role) => (
                            <span key={role} className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
                              <Users className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              {getRoleCount(role)} {getRoleLabel(role)}
                            </span>
                          ))}
                          {item.roles.length > 2 && (
                            <span className="text-[10px] sm:text-xs text-muted-foreground">
                              +{item.roles.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] sm:text-xs">
                        Public Access
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Menu Groups Permissions */}
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            Menu Groups & Services
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Access permissions for grouped service menus
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
          <div className="space-y-3 sm:space-y-4">
            {menuGroups.map((group) => {
              const badgeConfig = getMenuBadgeConfig(group.roles);
              const Icon = group.icon;
              const isExpanded = expandedGroups[group.id];
              
              return (
                <div key={group.id} className="border rounded-lg overflow-hidden">
                  <div 
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 cursor-pointer hover:bg-muted/50 transition-colors gap-3 min-h-[44px]"
                    onClick={() => toggleGroup(group.id)}
                  >
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm sm:text-base truncate">{group.title}</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          {group.submenus.length} submenu{group.submenus.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 sm:gap-4 ml-6 sm:ml-0">
                      {group.roles && group.roles.length > 0 ? (
                        <div className="flex flex-col items-start sm:items-end gap-1 sm:gap-2 flex-1">
                          {badgeConfig && (
                            <Badge variant="secondary" className={`flex items-center gap-1 text-[10px] sm:text-xs ${badgeConfig.className}`}>
                              <badgeConfig.icon className={badgeConfig.iconClassName} />
                              <span>{badgeConfig.label}</span>
                            </Badge>
                          )}
                          <div className="flex flex-wrap gap-1 justify-start sm:justify-end">
                            {group.roles.slice(0, 2).map((role) => (
                              <span key={role} className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
                                <Users className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                {getRoleCount(role)} {getRoleLabel(role)}
                              </span>
                            ))}
                            {group.roles.length > 2 && (
                              <span className="text-[10px] sm:text-xs text-muted-foreground">
                                +{group.roles.length - 2} more
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-[10px] sm:text-xs">
                          Public Access
                        </Badge>
                      )}
                      
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t bg-muted/20">
                      <div className="p-2 sm:p-4 space-y-2">
                        {group.submenus.map((submenu) => {
                          const SubmenuIcon = submenu.icon;
                          return (
                            <div key={submenu.id} className="flex items-center justify-between p-2 sm:p-3 bg-background rounded border gap-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <SubmenuIcon className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">{submenu.title}</span>
                              </div>
                              <span className="text-[10px] sm:text-xs text-muted-foreground truncate max-w-[100px] sm:max-w-none">{submenu.path}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Role Distribution */}
      {loading ? (
        <Card>
          <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
            <Skeleton className="h-5 sm:h-6 w-36 sm:w-48" />
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
            <div className="space-y-2 sm:space-y-3">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-10 sm:h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
              Role Distribution
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Number of users assigned to each role
            </CardDescription>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
              {roleCounts.map((roleCount) => (
                <div key={roleCount.role} className="flex items-center justify-between p-2 sm:p-3 border rounded-lg">
                  <span className="font-medium text-xs sm:text-sm truncate">{getRoleLabel(roleCount.role)}</span>
                  <Badge variant="secondary" className="px-2 sm:px-3 text-[10px] sm:text-xs ml-2 flex-shrink-0">
                    {roleCount.count} user{roleCount.count !== 1 ? 's' : ''}
                  </Badge>
                </div>
              ))}
              {roleCounts.length === 0 && (
                <p className="text-center text-muted-foreground py-4 text-sm col-span-full">No roles assigned yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PermissionsDashboard;
