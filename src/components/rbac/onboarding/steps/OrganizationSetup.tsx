
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Building2, Copy, CheckCircle2 } from 'lucide-react';

interface OrganizationSetupProps {
  onComplete: () => void;
}

export const OrganizationSetup: React.FC<OrganizationSetupProps> = ({ onComplete }) => {
  const { toast } = useToast();
  const [orgName, setOrgName] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [createdOrg, setCreatedOrg] = useState<any>(null);

  useEffect(() => {
    generateAccessCode();
  }, []);

  const generateAccessCode = () => {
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

      // Check if access code already exists
      const { data: existingCode, error: checkError } = await supabase
        .from('organizations')
        .select('id')
        .eq('access_code', accessCode)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingCode) {
        generateAccessCode();
        toast({
          title: 'Access Code Exists',
          description: 'Generated a new access code. Please try again.',
          variant: 'destructive'
        });
        return;
      }

      // Create the organization
      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name: orgName,
          access_code: accessCode,
          code: accessCode
        })
        .select()
        .single();

      if (error) throw error;

      setCreatedOrg(data);
      setIsCompleted(true);
      onComplete();

      toast({
        title: 'Organization Created',
        description: `Successfully created ${orgName} with access code ${accessCode}`,
      });

    } catch (error: any) {
      console.error('Error creating organization:', error);
      toast({
        title: 'Error creating organization',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setIsCreating(false);
    }
  };

  const copyAccessCode = () => {
    navigator.clipboard.writeText(accessCode);
    toast({
      title: 'Access Code Copied',
      description: 'Access code has been copied to clipboard',
    });
  };

  if (isCompleted && createdOrg) {
    return (
      <div className="space-y-4">
        <div className="flex items-center text-green-600 mb-4">
          <CheckCircle2 className="w-5 h-5 mr-2" />
          <span className="font-medium">Organization Successfully Created!</span>
        </div>
        
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="space-y-3">
              <div>
                <Label className="text-sm font-medium">Organization Name</Label>
                <p className="text-lg font-semibold">{createdOrg.name}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Access Code</Label>
                <div className="flex items-center space-x-2">
                  <code className="text-lg font-mono bg-white px-2 py-1 rounded border">
                    {createdOrg.access_code}
                  </code>
                  <Button size="sm" variant="outline" onClick={copyAccessCode}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Share this code with team members to join your organization
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Building2 className="w-12 h-12 mx-auto text-primary mb-4" />
        <h3 className="text-lg font-semibold">Create Your Organization</h3>
        <p className="text-muted-foreground">
          Set up your organization to manage team members and access control
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="org-name">Organization Name *</Label>
          <Input
            id="org-name"
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="Enter your organization name"
            disabled={isCreating}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="access-code">Access Code *</Label>
          <div className="flex space-x-2">
            <Input
              id="access-code"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              placeholder="Access code"
              className="flex-1"
              maxLength={6}
              disabled={isCreating}
            />
            <Button 
              onClick={generateAccessCode} 
              variant="outline"
              disabled={isCreating}
            >
              Generate
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            This code will be used by team members to join your organization
          </p>
        </div>

        <Button 
          onClick={createOrganization} 
          disabled={isCreating || !orgName || !accessCode}
          className="w-full"
        >
          {isCreating ? 'Creating Organization...' : 'Create Organization'}
        </Button>
      </div>
    </div>
  );
};
