
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const OrganizationManager: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  const [orgName, setOrgName] = useState('');
  const [accessCode, setAccessCode] = useState('');
  
  useEffect(() => {
    fetchOrganizations();
  }, []);
  
  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .order('name');
        
      if (error) throw error;
      
      setOrganizations(data || []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const generateAccessCode = () => {
    // Generate a random 6-character alphanumeric code
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setAccessCode(code);
  };
  
  const createOrganization = async () => {
    if (!orgName || !accessCode) {
      toast({
        title: 'Error',
        description: 'Please provide both organization name and access code',
        variant: 'destructive'
      });
      return;
    }
    
    try {
      setIsCreating(true);
      
      console.log('Creating organization:', { name: orgName, accessCode });
      
      // Check if organization with same name already exists
      const { data: existingOrg, error: nameCheckError } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('name', orgName)
        .maybeSingle();
        
      if (nameCheckError) {
        console.error('Name check error:', nameCheckError);
        throw nameCheckError;
      }
      
      if (existingOrg) {
        toast({
          title: 'Organization Already Exists',
          description: `An organization with the name "${orgName}" already exists. Please choose a different name.`,
          variant: 'destructive'
        });
        return;
      }
      
      // Check if access code already exists
      const { data: existingCode, error: codeCheckError } = await supabase
        .from('organizations')
        .select('id, access_code')
        .eq('access_code', accessCode)
        .maybeSingle();
        
      if (codeCheckError) {
        console.error('Code check error:', codeCheckError);
        throw codeCheckError;
      }
      
      if (existingCode) {
        toast({
          title: 'Access Code Already Exists',
          description: 'This access code is already in use. Please generate a new one.',
          variant: 'destructive'
        });
        return;
      }
      
      // Create the new organization
      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name: orgName,
          access_code: accessCode,
          code: accessCode // Set code to the same value as access_code to satisfy the schema
        })
        .select()
        .single();
        
      if (error) {
        console.error('Organization creation error:', error);
        throw error;
      }
      
      console.log('Organization created successfully:', data);
      
      // Update the user's organization if they're logged in
      if (user && user.id) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ 
            organization_id: data.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);
          
        if (updateError) {
          console.error('Profile update error:', updateError);
          // Don't throw here as the organization was created successfully
        }
      }
      
      toast({
        title: 'Organization Created',
        description: `Successfully created ${orgName} with access code ${accessCode}`,
      });
      
      setOrgName('');
      setAccessCode('');
      fetchOrganizations();
    } catch (error: any) {
      console.error('Error creating organization:', error);
      
      let errorMessage = 'An unknown error occurred';
      if (error.message?.includes('duplicate')) {
        errorMessage = 'Organization name or access code already exists';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: 'Error Creating Organization',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setIsCreating(false);
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create Organization</CardTitle>
          <CardDescription>
            Create a new healthcare organization and generate an access code for team members
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="org-name">Organization Name</Label>
            <Input
              id="org-name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Enter organization name"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="access-code">Access Code</Label>
            <div className="flex space-x-2">
              <Input
                id="access-code"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                placeholder="Access code"
                className="flex-1"
                maxLength={6}
              />
              <Button onClick={generateAccessCode} variant="outline">
                Generate
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              This code will be used by team members to join your organization
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            onClick={createOrganization} 
            disabled={isCreating || !orgName || !accessCode}
            className="w-full"
          >
            {isCreating ? 'Creating...' : 'Create Organization'}
          </Button>
        </CardFooter>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Organizations</CardTitle>
          <CardDescription>
            Manage existing healthcare organizations
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center">Loading organizations...</p>
          ) : organizations.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">
              No organizations found. Create one to get started.
            </p>
          ) : (
            <div className="space-y-4">
              {organizations.map((org) => (
                <div key={org.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-medium">{org.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Access Code: {org.access_code}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Created: {new Date(org.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
