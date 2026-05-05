/**
 * Dashboard Section Manager
 * Admin interface for configuring dashboard section visibility by role
 */

import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions, type UserRole } from '@/hooks/useSecurePermissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Save, LayoutDashboard, Globe, Users, RefreshCw, GripVertical } from 'lucide-react';

interface DashboardSectionConfig {
  id: string;
  dashboard_type: 'main' | 'twinsphere' | 'senior_care';
  section_id: string;
  section_name: string;
  section_order: number;
  allowed_roles: UserRole[];
  is_enabled: boolean;
  is_collapsible: boolean;
  default_collapsed: boolean;
}

const ALL_ROLES: UserRole[] = ['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'senior', 'family_member'];

const DASHBOARD_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  main: { label: 'Main Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  twinsphere: { label: 'TwinSphere Dashboard', icon: <Globe className="h-4 w-4" /> },
  senior_care: { label: 'Senior Care Dashboard', icon: <Users className="h-4 w-4" /> },
};

export const DashboardSectionManager: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin, loading: permLoading } = useSecurePermissions(user?.id);
  const [sections, setSections] = useState<DashboardSectionConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeDashboard, setActiveDashboard] = useState<'main' | 'twinsphere'>('main');

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('dashboard_section_config')
        .select('*')
        .order('section_order', { ascending: true });

      if (error) throw error;
      setSections((data || []) as DashboardSectionConfig[]);
    } catch (error) {
      console.error('Error fetching sections:', error);
      toast.error('Failed to load dashboard configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSection = (sectionId: string, field: 'is_enabled' | 'default_collapsed') => {
    setSections(prev => 
      prev.map(s => 
        s.id === sectionId ? { ...s, [field]: !s[field] } : s
      )
    );
  };

  const handleToggleRole = (sectionId: string, role: UserRole) => {
    setSections(prev =>
      prev.map(s => {
        if (s.id !== sectionId) return s;
        const hasRole = s.allowed_roles.includes(role);
        return {
          ...s,
          allowed_roles: hasRole
            ? s.allowed_roles.filter(r => r !== role)
            : [...s.allowed_roles, role]
        };
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update each section
      for (const section of sections) {
        const { error } = await supabase
          .from('dashboard_section_config')
          .update({
            allowed_roles: section.allowed_roles,
            is_enabled: section.is_enabled,
            default_collapsed: section.default_collapsed,
            section_order: section.section_order,
          })
          .eq('id', section.id);

        if (error) throw error;
      }
      
      toast.success('Dashboard configuration saved');
    } catch (error) {
      console.error('Error saving sections:', error);
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  if (permLoading || loading) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (!isAdmin()) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          You need admin permissions to manage dashboard sections.
        </CardContent>
      </Card>
    );
  }

  const filteredSections = sections.filter(s => s.dashboard_type === activeDashboard);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5" />
              Dashboard Section Configuration
            </CardTitle>
            <CardDescription>
              Configure which sections are visible to each role on dashboards
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchSections} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Changes
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Dashboard Type Tabs */}
        <Tabs value={activeDashboard} onValueChange={(v) => setActiveDashboard(v as 'main' | 'twinsphere')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="main" className="flex items-center gap-2">
              {DASHBOARD_LABELS.main.icon}
              <span className="hidden sm:inline">{DASHBOARD_LABELS.main.label}</span>
              <span className="sm:hidden">Main</span>
            </TabsTrigger>
            <TabsTrigger value="twinsphere" className="flex items-center gap-2">
              {DASHBOARD_LABELS.twinsphere.icon}
              <span className="hidden sm:inline">{DASHBOARD_LABELS.twinsphere.label}</span>
              <span className="sm:hidden">TwinSphere</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeDashboard} className="mt-4 space-y-4">
            {filteredSections.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No sections configured for this dashboard.
              </div>
            ) : (
              filteredSections.map((section) => (
                <Card key={section.id} className="border-muted">
                  <CardContent className="pt-4">
                    <div className="space-y-4">
                      {/* Section Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                          <div>
                            <h4 className="font-medium">{section.section_name}</h4>
                            <p className="text-xs text-muted-foreground">
                              Order: {section.section_order} • ID: {section.section_id}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <Switch
                              id={`enabled-${section.id}`}
                              checked={section.is_enabled}
                              onCheckedChange={() => handleToggleSection(section.id, 'is_enabled')}
                            />
                            <Label htmlFor={`enabled-${section.id}`} className="text-sm">
                              Enabled
                            </Label>
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              id={`collapsed-${section.id}`}
                              checked={section.default_collapsed}
                              onCheckedChange={() => handleToggleSection(section.id, 'default_collapsed')}
                            />
                            <Label htmlFor={`collapsed-${section.id}`} className="text-sm">
                              Collapsed
                            </Label>
                          </div>
                        </div>
                      </div>

                      {/* Role Checkboxes */}
                      <div className="border-t pt-4">
                        <Label className="text-sm text-muted-foreground mb-2 block">
                          Visible to roles:
                        </Label>
                        <div className="flex flex-wrap gap-3">
                          {ALL_ROLES.map(role => (
                            <div key={role} className="flex items-center gap-2">
                              <Checkbox
                                id={`${section.id}-${role}`}
                                checked={section.allowed_roles.includes(role)}
                                onCheckedChange={() => handleToggleRole(section.id, role)}
                              />
                              <Label 
                                htmlFor={`${section.id}-${role}`} 
                                className="text-sm capitalize cursor-pointer"
                              >
                                {role.replace('_', ' ')}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Current Roles Preview */}
                      <div className="flex flex-wrap gap-1">
                        {section.allowed_roles.map(role => (
                          <Badge key={role} variant="secondary" className="text-xs capitalize">
                            {role.replace('_', ' ')}
                          </Badge>
                        ))}
                        {section.allowed_roles.length === 0 && (
                          <Badge variant="destructive" className="text-xs">No roles assigned</Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default DashboardSectionManager;
