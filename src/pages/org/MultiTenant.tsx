import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Building2, Users, Shield, Trash2, Network, Eye, Settings } from 'lucide-react';
import { TenantUserManager } from '@/components/multi-tenant/TenantUserManager';
import { TenantModuleManager } from '@/components/multi-tenant/TenantModuleManager';
import { OrganizationDetailsDialog } from '@/components/org/OrganizationDetailsDialog';
import { OrganizationMobileLayout, OrgMobileInfoCard } from '@/components/organization/OrganizationMobileLayout';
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
  updated_at: string;
  member_count?: number;
}

const MultiTenant: React.FC = () => {
  const { hasPermission, user } = useAuth();
  const { toast } = useToast();
  
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingOrgId, setDeletingOrgId] = useState<string | null>(null);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  // Check if user has super_user permissions (only super_user can access multi-tenant)
  const isSuperUser = hasPermission(['super_user']);

  // If user is not a super user, redirect to unauthorized page
  if (!isSuperUser) {
    return <Navigate to="/unauthorized" replace />;
  }

  useEffect(() => {
    fetchAllOrganizations();
  }, []);

  const fetchAllOrganizations = async () => {
    try {
      setLoading(true);
      
      // Fetch all organizations
      const { data: orgsData, error: orgsError } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (orgsError) throw orgsError;

      // Get member counts for each organization
      const orgsWithCounts = await Promise.all(
        (orgsData || []).map(async (org) => {
          const { count, error } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', org.id);

          if (error) {
            console.error(`Error counting members for org ${org.id}:`, error);
            return { ...org, member_count: 0 };
          }

          return { ...org, member_count: count || 0 };
        })
      );

      setOrganizations(orgsWithCounts);
    } catch (error: any) {
      console.error('Error fetching organizations:', error);
      toast({
        title: 'Error',
        description: 'Failed to load organizations',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOrganization = async (org: Organization) => {
    if (!isSuperUser) {
      toast({
        title: 'Unauthorized',
        description: 'Only super users can delete organizations',
        variant: 'destructive'
      });
      return;
    }

    setDeletingOrgId(org.id);
    
    try {
      // Check if organization has members
      if (org.member_count && org.member_count > 0) {
        toast({
          title: 'Cannot Delete Organization',
          description: `This organization has ${org.member_count} member(s). Please remove all members first.`,
          variant: 'destructive'
        });
        return;
      }

      console.log(`Starting deletion process for organization: ${org.id}`);

      // Delete related records first to avoid foreign key constraints
      
      // 1. Delete team rewards
      const { error: teamRewardsError } = await supabase
        .from('team_rewards')
        .delete()
        .eq('organization_id', org.id);

      if (teamRewardsError) {
        console.error('Error deleting team rewards:', teamRewardsError);
        throw new Error(`Failed to delete team rewards: ${teamRewardsError.message}`);
      }

      // 2. Delete medical teams
      const { error: medicalTeamsError } = await supabase
        .from('medical_teams')
        .delete()
        .eq('organization_id', org.id);

      if (medicalTeamsError) {
        console.error('Error deleting medical teams:', medicalTeamsError);
        throw new Error(`Failed to delete medical teams: ${medicalTeamsError.message}`);
      }

      // 3. Delete behavioral compliance records
      const { error: behavioralComplianceError } = await supabase
        .from('behavioral_compliance')
        .delete()
        .eq('organization_id', org.id);

      if (behavioralComplianceError) {
        console.error('Error deleting behavioral compliance:', behavioralComplianceError);
        // Continue even if this fails as it might not exist
      }

      // 4. Delete AI nudges related to the organization (through medical teams)
      const { error: nudgesError } = await supabase
        .from('ai_nudges')
        .delete()
        .in('medical_team_id', []);

      if (nudgesError) {
        console.error('Error deleting nudges:', nudgesError);
        // Continue even if this fails
      }

      // 5. Update profiles to remove organization reference
      const { error: profilesError } = await supabase
        .from('profiles')
        .update({ organization_id: null })
        .eq('organization_id', org.id);

      if (profilesError) {
        console.error('Error updating profiles:', profilesError);
        throw new Error(`Failed to update profiles: ${profilesError.message}`);
      }

      // 6. Finally, delete the organization
      const { error: orgError } = await supabase
        .from('organizations')
        .delete()
        .eq('id', org.id);

      if (orgError) {
        console.error('Error deleting organization:', orgError);
        throw new Error(`Failed to delete organization: ${orgError.message}`);
      }

      toast({
        title: 'Organization Deleted',
        description: `Successfully deleted ${org.name}`,
      });

      // Refresh the organizations list
      await fetchAllOrganizations();

    } catch (error: any) {
      console.error('Error deleting organization:', error);
      toast({
        title: 'Error',
        description: `Failed to delete organization: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setDeletingOrgId(null);
    }
  };

  const getStatusBadge = (memberCount: number) => {
    if (memberCount === 0) return { variant: 'destructive' as const, label: 'Empty' };
    if (memberCount < 5) return { variant: 'outline' as const, label: 'Small' };
    if (memberCount < 20) return { variant: 'default' as const, label: 'Medium' };
    return { variant: 'secondary' as const, label: 'Large' };
  };

  const handleViewDetails = (organization: Organization) => {
    setSelectedOrganization(organization);
    setDetailsDialogOpen(true);
  };

  return (
    <OrganizationMobileLayout
      title="Multi-Tenant Management"
      description="Manage and monitor all organizations across the platform"
      icon={Network}
      badges={[
        { label: `${organizations.length} Organizations`, variant: 'default', icon: Building2 },
        { label: `${organizations.reduce((sum, org) => sum + (org.member_count || 0), 0)} Total Members`, variant: 'secondary', icon: Users },
        { label: 'Super Admin', variant: 'outline', icon: Shield }
      ]}
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="p-3 sm:p-4 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Building2 className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">Total Organizations</span>
              <span className="xs:hidden">Orgs</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className="text-xl sm:text-2xl font-bold">{organizations.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="p-3 sm:p-4 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden xs:inline">Total Members</span>
              <span className="xs:hidden">Members</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className="text-xl sm:text-2xl font-bold">
              {organizations.reduce((sum, org) => sum + (org.member_count || 0), 0)}
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-2 sm:col-span-1">
          <CardHeader className="p-3 sm:p-4 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
              Active Organizations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className="text-xl sm:text-2xl font-bold">
              {organizations.filter(org => (org.member_count || 0) > 0).length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-base sm:text-lg">All Organizations</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Manage and monitor all organizations across the platform
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          {/* Mobile Card View */}
          <div className="block sm:hidden space-y-3 p-4">
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : organizations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No organizations found</div>
            ) : (
              organizations.map(org => {
                const status = getStatusBadge(org.member_count || 0);
                return (
                  <Card key={org.id} className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{org.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{org.id.slice(0, 12)}...</p>
                        </div>
                        <Badge variant={status.variant} className="text-xs flex-shrink-0">
                          {status.label}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3 text-muted-foreground" />
                          <span>{org.member_count || 0}</span>
                        </div>
                        <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
                          {org.access_code}
                        </code>
                      </div>
                      
                      <div className="flex items-center justify-between gap-2 pt-2 border-t">
                        <span className="text-xs text-muted-foreground">
                          {new Date(org.created_at).toLocaleDateString()}
                        </span>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="text-xs h-8"
                            onClick={() => handleViewDetails(org)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                disabled={deletingOrgId === org.id}
                                className="text-destructive hover:text-destructive h-8"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Organization</AlertDialogTitle>
                                <AlertDialogDescription className="text-sm">
                                  Are you sure you want to delete "{org.name}"? This action cannot be undone.
                                  {org.member_count && org.member_count > 0 && (
                                    <span className="block mt-2 text-destructive font-medium">
                                      Warning: This organization has {org.member_count} member(s). 
                                      You must remove all members first.
                                    </span>
                                  )}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteOrganization(org)}
                                  className="bg-destructive hover:bg-destructive/90"
                                  disabled={org.member_count && org.member_count > 0}
                                >
                                  {org.member_count && org.member_count > 0 ? 'Cannot Delete' : 'Delete'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block rounded-md border">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[150px]">Organization</TableHead>
                    <TableHead className="min-w-[100px]">Access Code</TableHead>
                    <TableHead className="min-w-[80px]">Members</TableHead>
                    <TableHead className="min-w-[80px]">Status</TableHead>
                    <TableHead className="min-w-[100px]">Created</TableHead>
                    <TableHead className="min-w-[150px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4">Loading...</TableCell>
                    </TableRow>
                  ) : organizations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-4">No organizations found</TableCell>
                    </TableRow>
                  ) : (
                    organizations.map(org => {
                      const status = getStatusBadge(org.member_count || 0);
                      return (
                        <TableRow key={org.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{org.name}</p>
                              <p className="text-xs text-muted-foreground">{org.id.slice(0, 12)}...</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="bg-muted px-2 py-1 rounded text-sm">
                              {org.access_code}
                            </code>
                          </TableCell>
                          <TableCell>{org.member_count || 0}</TableCell>
                          <TableCell>
                            <Badge variant={status.variant}>
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(org.created_at).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleViewDetails(org)}
                              >
                                View Details
                              </Button>
                              
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    disabled={deletingOrgId === org.id}
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                  >
                                    {deletingOrgId === org.id ? (
                                      'Deleting...'
                                    ) : (
                                      <Trash2 className="h-3 w-3" />
                                    )}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Organization</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{org.name}"? This action cannot be undone.
                                      This will also delete all related team rewards, medical teams, and other associated data.
                                      {org.member_count && org.member_count > 0 && (
                                        <span className="block mt-2 text-destructive font-medium">
                                          Warning: This organization has {org.member_count} member(s). 
                                          You must remove all members before deleting the organization.
                                        </span>
                                      )}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteOrganization(org)}
                                      className="bg-destructive hover:bg-destructive/90"
                                      disabled={org.member_count && org.member_count > 0}
                                    >
                                      {org.member_count && org.member_count > 0 ? 'Cannot Delete' : 'Delete'}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      <TenantUserManager
        organizations={organizations}
        onTransferComplete={fetchAllOrganizations}
      />

      <TenantModuleManager organizations={organizations} />

      <OrganizationDetailsDialog
        organization={selectedOrganization}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
      />
    </OrganizationMobileLayout>
  );
};

export default MultiTenant;
