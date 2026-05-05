
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Edit, Trash2, Users, Building2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface Organization {
  id: string;
  name: string;
  access_code: string;
  created_at: string;
  user_count?: number;
}

interface OrganizationListProps {
  organizations: Organization[];
  onOrganizationUpdate: () => void;
}

export const OrganizationList: React.FC<OrganizationListProps> = ({
  organizations,
  onOrganizationUpdate
}) => {
  const { toast } = useToast();
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [editFormData, setEditFormData] = useState({ name: '', access_code: '' });
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEditClick = (org: Organization) => {
    setEditingOrg(org);
    setEditFormData({ name: org.name, access_code: org.access_code });
    setIsEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingOrg) return;

    setLoading(true);
    try {
      // Check for duplicate name (excluding current org)
      const { data: existingOrg, error: checkError } = await supabase
        .from('organizations')
        .select('id')
        .eq('name', editFormData.name)
        .neq('id', editingOrg.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingOrg) {
        toast({
          title: 'Duplicate Organization',
          description: 'An organization with this name already exists.',
          variant: 'destructive'
        });
        return;
      }

      // Check for duplicate access code (excluding current org)
      const { data: existingCode, error: codeCheckError } = await supabase
        .from('organizations')
        .select('id')
        .eq('access_code', editFormData.access_code)
        .neq('id', editingOrg.id)
        .maybeSingle();

      if (codeCheckError) throw codeCheckError;

      if (existingCode) {
        toast({
          title: 'Duplicate Access Code',
          description: 'This access code is already in use.',
          variant: 'destructive'
        });
        return;
      }

      const { error } = await supabase
        .from('organizations')
        .update({
          name: editFormData.name,
          access_code: editFormData.access_code,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingOrg.id);

      if (error) throw error;

      toast({
        title: 'Organization Updated',
        description: `Successfully updated ${editFormData.name}`,
      });

      setIsEditDialogOpen(false);
      setEditingOrg(null);
      onOrganizationUpdate();

    } catch (error: any) {
      console.error('Error updating organization:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update organization',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (org: Organization) => {
    setLoading(true);
    try {
      // Check if organization has users
      const { data: users, error: usersError } = await supabase
        .from('profiles')
        .select('id')
        .eq('organization_id', org.id);

      if (usersError) throw usersError;

      if (users && users.length > 0) {
        toast({
          title: 'Cannot Delete Organization',
          description: `This organization has ${users.length} user(s). Please remove all users first.`,
          variant: 'destructive'
        });
        return;
      }

      const { error } = await supabase
        .from('organizations')
        .delete()
        .eq('id', org.id);

      if (error) throw error;

      toast({
        title: 'Organization Deleted',
        description: `Successfully deleted ${org.name}`,
      });

      onOrganizationUpdate();

    } catch (error: any) {
      console.error('Error deleting organization:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete organization',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const generateAccessCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setEditFormData(prev => ({ ...prev, access_code: code }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Organizations ({organizations.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {organizations.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No organizations found. Create one to get started.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Access Code</TableHead>
                <TableHead>Users</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((org) => (
                <TableRow key={org.id}>
                  <TableCell className="font-medium">{org.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{org.access_code}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {org.user_count || 0}
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(org.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Dialog open={isEditDialogOpen && editingOrg?.id === org.id} onOpenChange={setIsEditDialogOpen}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(org)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit Organization</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="edit-name">Organization Name</Label>
                              <Input
                                id="edit-name"
                                value={editFormData.name}
                                onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                                placeholder="Enter organization name"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-code">Access Code</Label>
                              <div className="flex gap-2">
                                <Input
                                  id="edit-code"
                                  value={editFormData.access_code}
                                  onChange={(e) => setEditFormData(prev => ({ ...prev, access_code: e.target.value.toUpperCase() }))}
                                  placeholder="Access code"
                                  maxLength={6}
                                />
                                <Button onClick={generateAccessCode} variant="outline" size="sm">
                                  Generate
                                </Button>
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                                Cancel
                              </Button>
                              <Button onClick={handleEditSave} disabled={loading}>
                                {loading ? 'Saving...' : 'Save Changes'}
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Organization</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{org.name}"? This action cannot be undone.
                              {org.user_count && org.user_count > 0 && (
                                <span className="block mt-2 text-red-600 font-medium">
                                  Warning: This organization has {org.user_count} user(s).
                                </span>
                              )}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(org)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
