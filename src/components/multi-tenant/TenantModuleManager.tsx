import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Settings, Save, Loader2 } from 'lucide-react';
import { menuGroups, mainMenuItems } from '@/components/layout/sidebar/menuData';

interface Organization {
  id: string;
  name: string;
}

interface TenantModuleManagerProps {
  organizations: Organization[];
}

// Derive all available modules from sidebar menu data
const allModules = [
  ...menuGroups.map(g => ({ id: g.id, label: g.title, type: 'group' as const })),
  ...mainMenuItems.map(i => ({ id: i.id, label: i.title, type: 'item' as const })),
];

export const TenantModuleManager: React.FC<TenantModuleManagerProps> = ({ organizations }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [enabledModuleIds, setEnabledModuleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedOrgId) fetchModules(selectedOrgId);
  }, [selectedOrgId]);

  const fetchModules = async (orgId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tenant_enabled_modules')
        .select('module_id')
        .eq('organization_id', orgId);

      if (error) throw error;
      setEnabledModuleIds(new Set((data || []).map(r => r.module_id)));
    } catch (err: any) {
      console.error('Error fetching tenant modules:', err);
      toast({ title: 'Error', description: 'Failed to load module configuration', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (moduleId: string) => {
    setEnabledModuleIds(prev => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedOrgId || !user) return;
    setSaving(true);
    try {
      // Delete existing entries for this org
      const { error: deleteError } = await supabase
        .from('tenant_enabled_modules')
        .delete()
        .eq('organization_id', selectedOrgId);

      if (deleteError) throw deleteError;

      // Insert new entries
      if (enabledModuleIds.size > 0) {
        const rows = Array.from(enabledModuleIds).map(moduleId => ({
          organization_id: selectedOrgId,
          module_id: moduleId,
          enabled_by: user.id,
        }));

        const { error: insertError } = await supabase
          .from('tenant_enabled_modules')
          .insert(rows);

        if (insertError) throw insertError;
      }

      // Invalidate tenant modules cache
      queryClient.invalidateQueries({ queryKey: ['tenant-enabled-modules'] });

      const orgName = organizations.find(o => o.id === selectedOrgId)?.name ?? 'Organization';
      toast({
        title: 'Modules Updated',
        description: enabledModuleIds.size > 0
          ? `${enabledModuleIds.size} module(s) enabled for ${orgName}`
          : `All module restrictions removed for ${orgName} (full access)`,
      });
    } catch (err: any) {
      console.error('Error saving tenant modules:', err);
      toast({ title: 'Error', description: 'Failed to save module configuration', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
          Tenant Module Manager
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Control which sidebar modules are visible for users in each organization.
          If no modules are selected, users see all role-permitted items (no restriction).
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
        <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
          <SelectTrigger className="w-full sm:w-80">
            <SelectValue placeholder="Select an organization..." />
          </SelectTrigger>
          <SelectContent>
            {organizations.map(org => (
              <SelectItem key={org.id} value={org.id}>{org.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedOrgId && !loading && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {allModules.map(mod => (
                <label
                  key={mod.id}
                  className="flex items-center gap-2 p-2 rounded-md border cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    checked={enabledModuleIds.has(mod.id)}
                    onCheckedChange={() => toggleModule(mod.id)}
                  />
                  <span className="text-sm">{mod.label}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {mod.type === 'group' ? 'Group' : 'Item'}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button onClick={handleSave} disabled={saving} size="sm">
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Configuration
              </Button>
              <span className="text-xs text-muted-foreground">
                {enabledModuleIds.size === 0
                  ? 'No restrictions — users see all role-permitted modules'
                  : `${enabledModuleIds.size} module(s) enabled`}
              </span>
            </div>
          </>
        )}

        {loading && (
          <div className="flex items-center gap-2 py-4 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading module configuration...
          </div>
        )}
      </CardContent>
    </Card>
  );
};
