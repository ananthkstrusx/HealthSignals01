
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Edit, Trash2, UserCircle, Mail } from 'lucide-react';
import { UserRole } from '@/types/user';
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

interface User {
  id: string;
  contact_email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  organization_id: string | null;
  is_active: boolean;
  created_at: string;
}

interface Organization {
  id: string;
  name: string;
}

interface UserListProps {
  users: User[];
  organizations: Organization[];
  onUserUpdate: () => void;
}

const roleColors = {
  super_user: 'bg-red-100 text-red-800 border-red-200',
  org_admin: 'bg-purple-100 text-purple-800 border-purple-200',
  physician: 'bg-blue-100 text-blue-800 border-blue-200',
  nurse: 'bg-green-100 text-green-800 border-green-200',
  pa_admin: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  patient: 'bg-gray-100 text-gray-800 border-gray-200',
};

const availableRoles: { value: UserRole; label: string }[] = [
  { value: 'patient', label: 'Patient' },
  { value: 'physician', label: 'Physician' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'pa_admin', label: 'PA Admin' },
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'super_user', label: 'Super User' },
];

export const UserList: React.FC<UserListProps> = ({
  users,
  organizations,
  onUserUpdate
}) => {
  const { toast } = useToast();
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({
    contact_email: '',
    first_name: '',
    last_name: '',
    role: 'patient' as UserRole,
    organization_id: ''
  });
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const getOrganizationName = (orgId: string | null): string => {
    if (!orgId) return 'No Organization';
    const org = organizations.find(o => o.id === orgId);
    return org ? org.name : 'Unknown Organization';
  };

  const handleEditClick = (user: User) => {
    setEditingUser(user);
    setEditFormData({
      contact_email: user.contact_email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
      organization_id: user.organization_id || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingUser) return;

    setLoading(true);
    try {
      // Check for duplicate email (excluding current user)
      const { data: existingUser, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('contact_email', editFormData.contact_email)
        .neq('id', editingUser.id)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingUser) {
        toast({
          title: 'Duplicate Email',
          description: 'A user with this email already exists.',
          variant: 'destructive'
        });
        return;
      }

      // Update profile (without role - role is in user_roles table)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          contact_email: editFormData.contact_email,
          first_name: editFormData.first_name,
          last_name: editFormData.last_name,
          organization_id: editFormData.organization_id || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingUser.id);

      if (profileError) throw profileError;

      // Update role separately in user_roles table if it changed
      if (editFormData.role !== editingUser.role) {
        // Check if user has an existing role entry
        const { data: existingRole } = await supabase
          .from('user_roles')
          .select('id')
          .eq('user_id', editingUser.id)
          .maybeSingle();

        if (existingRole) {
          // Update existing role
          const { error: roleError } = await supabase
            .from('user_roles')
            .update({ role: editFormData.role })
            .eq('user_id', editingUser.id);

          if (roleError) throw roleError;
        } else {
          // Insert new role
          const { error: roleError } = await supabase
            .from('user_roles')
            .insert({ user_id: editingUser.id, role: editFormData.role });

          if (roleError) throw roleError;
        }
      }

      toast({
        title: 'User Updated',
        description: `Successfully updated ${editFormData.first_name} ${editFormData.last_name}`,
      });

      setIsEditDialogOpen(false);
      setEditingUser(null);
      onUserUpdate();

    } catch (error: any) {
      console.error('Error updating user:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update user',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (user: User) => {
    setLoading(true);
    try {
      // SECURITY FIX: Check protected status from database instead of hardcoded email
      const { data: isProtected, error: protectedError } = await supabase
        .rpc('is_user_protected', { p_user_id: user.id });

      if (protectedError) {
        console.error('Error checking protected status:', protectedError);
      }

      if (isProtected) {
        toast({
          title: 'Cannot Delete User',
          description: 'This user is protected and cannot be deleted.',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: 'User Deleted',
        description: `Successfully deleted ${user.first_name} ${user.last_name}`,
      });

      onUserUpdate();

    } catch (error: any) {
      console.error('Error deleting user:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete user',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCircle className="h-5 w-5" />
          Users ({users.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No users found. Create some users to get started.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <UserCircle className="w-8 h-8 text-gray-400" />
                      <div>
                        <div className="font-medium">
                          {user.first_name} {user.last_name}
                        </div>
                        <div className="text-sm text-gray-500 flex items-center mt-1">
                          <Mail className="w-3 h-3 mr-1" />
                          {user.contact_email}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline" 
                      className={`${roleColors[user.role]} font-medium`}
                    >
                      {user.role.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>{getOrganizationName(user.organization_id)}</TableCell>
                  <TableCell>
                    <Badge variant={user.is_active ? "default" : "secondary"}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(user.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Dialog open={isEditDialogOpen && editingUser?.id === user.id} onOpenChange={setIsEditDialogOpen}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(user)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit User</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="edit-first-name">First Name</Label>
                                <Input
                                  id="edit-first-name"
                                  value={editFormData.first_name}
                                  onChange={(e) => setEditFormData(prev => ({ ...prev, first_name: e.target.value }))}
                                  placeholder="First name"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="edit-last-name">Last Name</Label>
                                <Input
                                  id="edit-last-name"
                                  value={editFormData.last_name}
                                  onChange={(e) => setEditFormData(prev => ({ ...prev, last_name: e.target.value }))}
                                  placeholder="Last name"
                                />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-email">Email</Label>
                              <Input
                                id="edit-email"
                                type="email"
                                value={editFormData.contact_email}
                                onChange={(e) => setEditFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                                placeholder="Email address"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-role">Role</Label>
                              <Select
                                value={editFormData.role}
                                onValueChange={(value: UserRole) => setEditFormData(prev => ({ ...prev, role: value }))}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {availableRoles.map((role) => (
                                    <SelectItem key={role.value} value={role.value}>
                                      {role.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="edit-organization">Organization</Label>
                              <Select
                                value={editFormData.organization_id}
                                onValueChange={(value) => setEditFormData(prev => ({ ...prev, organization_id: value === 'none' ? '' : value }))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select organization" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">No Organization</SelectItem>
                                  {organizations.map((org) => (
                                    <SelectItem key={org.id} value={org.id}>
                                      {org.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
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

                      {/* SECURITY FIX: Delete button always visible, protection checked server-side */}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete User</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete "{user.first_name} {user.last_name}"? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(user)}>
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
