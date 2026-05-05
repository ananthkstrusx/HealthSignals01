import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { Building2, Loader2, Save, X, Pencil, Users } from 'lucide-react';

interface Organization {
  id: string;
  name: string;
  industry?: string | null;
  size?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
  country_name?: string | null;
  code?: string | null;
  access_code?: string | null;
  created_at: string;
  updated_at?: string;
  member_count?: number;
  [key: string]: any; // Allow additional properties
}

interface OrganizationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefresh?: () => void;
}

export const OrganizationsDialog: React.FC<OrganizationsDialogProps> = ({
  open,
  onOpenChange,
  onRefresh
}) => {
  const { user: currentUser } = useAuth();
  const { isAdmin } = useSecurePermissions(currentUser?.id);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Organization>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchOrganizations();
    }
  }, [open]);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch member counts for each organization
      const orgsWithCounts = await Promise.all(
        (data || []).map(async (org) => {
          const { count } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', org.id);

          return { ...org, member_count: count || 0 };
        })
      );

      setOrganizations(orgsWithCounts);
    } catch (error: any) {
      console.error('Error fetching organizations:', error);
      toast.error('Failed to load organizations');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (org: Organization) => {
    setEditingId(org.id);
    setEditForm({
      name: org.name,
      industry: org.industry,
      size: org.size,
      address: org.address,
      city: org.city,
      state: org.state,
      postal_code: org.postal_code,
      country: org.country,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (orgId: string) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('organizations')
        .update(editForm)
        .eq('id', orgId);

      if (error) throw error;

      toast.success('Organization updated successfully');
      setEditingId(null);
      setEditForm({});
      fetchOrganizations();
      onRefresh?.();
    } catch (error: any) {
      console.error('Error updating organization:', error);
      toast.error('Failed to update organization');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Organizations
          </DialogTitle>
          <DialogDescription>
            {isAdmin() ? 'View and edit organization details' : 'View organization details'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : organizations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No organizations found
            </div>
          ) : (
            <div className="space-y-4">
              {organizations.map((org) => (
                <div
                  key={org.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  {editingId === org.id ? (
                    // Edit mode
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor={`name_${org.id}`}>Organization Name</Label>
                        <Input
                          id={`name_${org.id}`}
                          value={editForm.name || ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, name: e.target.value })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor={`industry_${org.id}`}>Industry</Label>
                          <Input
                            id={`industry_${org.id}`}
                            value={editForm.industry || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, industry: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`size_${org.id}`}>Size</Label>
                          <Input
                            id={`size_${org.id}`}
                            value={editForm.size || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, size: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor={`address_${org.id}`}>Address</Label>
                        <Input
                          id={`address_${org.id}`}
                          value={editForm.address || ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, address: e.target.value })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <Label htmlFor={`city_${org.id}`}>City</Label>
                          <Input
                            id={`city_${org.id}`}
                            value={editForm.city || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, city: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`state_${org.id}`}>State</Label>
                          <Input
                            id={`state_${org.id}`}
                            value={editForm.state || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, state: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`country_${org.id}`}>Country</Label>
                          <Input
                            id={`country_${org.id}`}
                            value={editForm.country || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, country: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => saveEdit(org.id)}
                          disabled={saving || !editForm.name}
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4 mr-1" />
                          )}
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelEdit}
                          disabled={saving}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-semibold text-lg">{org.name}</div>
                          {org.industry && (
                            <div className="text-sm text-muted-foreground">
                              Industry: {org.industry}
                            </div>
                          )}
                          {org.address && (
                            <div className="text-sm text-muted-foreground mt-1">
                              {org.address}
                              {org.city && `, ${org.city}`}
                              {org.state && `, ${org.state}`}
                              {org.country && ` - ${org.country}`}
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">
                              {org.member_count} member{org.member_count !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Created: {new Date(org.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {org.size && <Badge variant="outline">{org.size}</Badge>}
                          {isAdmin() && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEdit(org)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
