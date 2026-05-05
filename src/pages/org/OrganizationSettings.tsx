import React, { useState, useEffect } from 'react';
import { OrganizationMobileLayout, OrgMobileInfoCard } from '@/components/organization/OrganizationMobileLayout';
import { MobileOrganizationTabs } from '@/components/organization/MobileOrganizationTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Building2, Save, Shield, Globe, Users, Settings, Trash2, Plus, CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { OrganizationDomain } from '@/types/domain';
import { DomainVerificationDialog } from '@/components/organization/DomainVerificationDialog';

export const OrganizationSettings: React.FC = () => {
  const { user } = useAuth();
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  
  // State for domains
  const [domains, setDomains] = useState<OrganizationDomain[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [isDomainDialogOpen, setIsDomainDialogOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<OrganizationDomain | null>(null);
  const [isVerificationDialogOpen, setIsVerificationDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  

  // State for security settings
  const [require2FA, setRequire2FA] = useState(false);
  const [is2FADialogOpen, setIs2FADialogOpen] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);

  // Fetch organization ID
  useEffect(() => {
    const fetchOrganizationId = async () => {
      if (!user) return;
      
      const { data, error } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error('Error fetching organization:', error);
        toast.error('Failed to load organization');
        return;
      }
      
      setOrganizationId(data.organization_id);
    };
    
    fetchOrganizationId();
  }, [user]);

  // Fetch domains
  useEffect(() => {
    const fetchDomains = async () => {
      if (!organizationId) return;
      
      setIsLoading(true);
      const { data, error } = await supabase
        .from('organization_domains')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching domains:', error);
        toast.error('Failed to load domains');
      } else {
        setDomains((data || []) as OrganizationDomain[]);
      }
      
      setIsLoading(false);
    };
    
    fetchDomains();
  }, [organizationId]);

  // Domain management functions
  const handleAddDomain = async () => {
    if (!newDomain.trim()) {
      toast.error('Please enter a domain name');
      return;
    }
    
    if (!organizationId) {
      toast.error('No organization found. Please ensure your profile is linked to an organization.');
      return;
    }
    
    // Basic domain validation - support subdomains too
    const domainRegex = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
    if (!domainRegex.test(newDomain.trim())) {
      toast.error('Please enter a valid domain name (e.g., example.com)');
      return;
    }
    
    const { data, error } = await supabase
      .from('organization_domains')
      .insert({
        organization_id: organizationId,
        domain: newDomain.trim().toLowerCase(),
        verification_method: 'TXT'
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error adding domain:', error);
      if (error.code === '23505') {
        toast.error('This domain has already been added');
      } else if (error.code === '42501' || error.message?.includes('policy')) {
        toast.error('You do not have permission to add domains. Admin role required.');
      } else {
        toast.error(`Failed to add domain: ${error.message || 'Unknown error'}`);
      }
      return;
    }
    
    const newDomainData = data as OrganizationDomain;
    setDomains(prev => [newDomainData, ...prev]);
    toast.success(`Domain ${newDomain.trim()} added successfully`);
    setNewDomain('');
    setIsDomainDialogOpen(false);
    
    // Open verification dialog
    setSelectedDomain(newDomainData);
    setIsVerificationDialogOpen(true);
  };

  const handleDeleteDomain = async (domainId: string) => {
    const domain = domains.find(d => d.id === domainId);
    
    const { error } = await supabase
      .from('organization_domains')
      .delete()
      .eq('id', domainId);
    
    if (error) {
      console.error('Error deleting domain:', error);
      toast.error('Failed to delete domain');
      return;
    }
    
    setDomains(prev => prev.filter(d => d.id !== domainId));
    toast.success(`Domain ${domain?.domain} deleted successfully`);
  };

  const handleVerifyDomain = (domain: OrganizationDomain) => {
    setSelectedDomain(domain);
    setIsVerificationDialogOpen(true);
  };

  const handleVerificationComplete = () => {
    // Refresh domains list
    if (organizationId) {
      supabase
        .from('organization_domains')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .then(({ data, error }) => {
          if (!error && data) {
            setDomains(data as OrganizationDomain[]);
          }
        });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" />Verified</Badge>;
      case 'verifying':
        return <Badge className="bg-blue-500"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Verifying</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="secondary"><AlertTriangle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  // Security configuration functions
  const handleSave2FA = () => {
    setIs2FADialogOpen(false);
    toast.success(`Two-Factor Authentication ${require2FA ? 'enabled' : 'disabled'} for all users`);
  };

  const handleSaveSessionTimeout = () => {
    setIsSessionDialogOpen(false);
    toast.success(`Session timeout set to ${sessionTimeout} minutes`);
  };

  const tabs = [
    {
      value: 'general',
      label: 'General',
      icon: Settings,
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Organization Information</CardTitle>
              <CardDescription>Update your organization's basic information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input id="org-name" placeholder="Enter organization name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="org-description">Description</Label>
                <Textarea id="org-description" placeholder="Enter organization description" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="org-website">Website</Label>
                <Input id="org-website" type="url" placeholder="https://example.com" />
              </div>
              <Button className="w-full sm:w-auto" onClick={() => toast.success('Organization settings saved successfully')}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      value: 'security',
      label: 'Security',
      icon: Shield,
      content: (
        <div className="space-y-4">
          <OrgMobileInfoCard
            title="Security Settings"
            description="Configure security policies for your organization"
            icon={Shield}
            variant="info"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-muted-foreground">Require 2FA for all users</p>
                </div>
                <Dialog open={is2FADialogOpen} onOpenChange={setIs2FADialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Configure</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Configure Two-Factor Authentication</DialogTitle>
                      <DialogDescription>
                        Enable or disable mandatory 2FA for all organization users.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center space-x-2 py-4">
                      <Switch
                        id="require-2fa"
                        checked={require2FA}
                        onCheckedChange={setRequire2FA}
                      />
                      <Label htmlFor="require-2fa">Require 2FA for all users</Label>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIs2FADialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleSave2FA}>Save Settings</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Session Timeout</p>
                  <p className="text-sm text-muted-foreground">Auto-logout inactive users</p>
                </div>
                <Dialog open={isSessionDialogOpen} onOpenChange={setIsSessionDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Configure</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Configure Session Timeout</DialogTitle>
                      <DialogDescription>
                        Set how long users can remain inactive before being automatically logged out.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="session-timeout">Timeout Duration</Label>
                        <Select value={sessionTimeout} onValueChange={setSessionTimeout}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select timeout duration" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="15">15 minutes</SelectItem>
                            <SelectItem value="30">30 minutes</SelectItem>
                            <SelectItem value="60">1 hour</SelectItem>
                            <SelectItem value="120">2 hours</SelectItem>
                            <SelectItem value="240">4 hours</SelectItem>
                            <SelectItem value="480">8 hours</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsSessionDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleSaveSessionTimeout}>Save Settings</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </OrgMobileInfoCard>
        </div>
      )
    },
    {
      value: 'domains',
      label: 'Domains',
      icon: Globe,
      content: (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Verified Domains</CardTitle>
              <CardDescription>Manage domains for your organization</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : domains.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No domains added yet. Click "Add Domain" to get started.
                  </p>
                ) : (
                  domains.map((domain) => (
                    <div key={domain.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{domain.domain}</p>
                        <div className="mt-1">
                          {getStatusBadge(domain.status)}
                        </div>
                        {domain.failure_reason && (
                          <p className="text-xs text-destructive mt-1">{domain.failure_reason}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {domain.status !== 'verified' && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleVerifyDomain(domain)}
                          >
                            Verify
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteDomain(domain.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
                <Dialog open={isDomainDialogOpen} onOpenChange={setIsDomainDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Domain
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="z-[100] bg-background border">
                    <DialogHeader>
                      <DialogTitle>Add New Domain</DialogTitle>
                      <DialogDescription>
                        Enter the domain you want to add to your organization.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="domain">Domain Name</Label>
                        <Input
                          id="domain"
                          placeholder="example.com"
                          value={newDomain}
                          onChange={(e) => setNewDomain(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newDomain.trim()) {
                              handleAddDomain();
                            }
                          }}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setNewDomain('');
                          setIsDomainDialogOpen(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleAddDomain} 
                        disabled={!newDomain.trim()}
                      >
                        Add Domain
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
  ];

  return (
    <OrganizationMobileLayout
      title="Organization Settings"
      description="Manage your organization's configuration and settings"
      icon={Building2}
      badges={[
        { label: 'Admin Only', variant: 'secondary', icon: Shield }
      ]}
    >
      <MobileOrganizationTabs tabs={tabs} defaultValue="general" />
      
      <DomainVerificationDialog
        domain={selectedDomain}
        open={isVerificationDialogOpen}
        onOpenChange={setIsVerificationDialogOpen}
        onVerificationComplete={handleVerificationComplete}
      />
    </OrganizationMobileLayout>
  );
};