
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Building2, CheckCircle } from 'lucide-react';

export const QuickOrganizationSetup: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [orgName, setOrgName] = useState('Trinity Health Inc');
  const [accessCode, setAccessCode] = useState('TH2024');
  const [isCreated, setIsCreated] = useState(false);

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

    setLoading(true);
    
    try {
      // Check if organization already exists
      const { data: existingOrg, error: checkError } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('name', orgName)
        .maybeSingle();
        
      if (checkError) throw checkError;
      
      if (existingOrg) {
        toast({
          title: 'Organization Already Exists',
          description: `${orgName} is already set up.`,
        });
        setIsCreated(true);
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
      
      console.log('Organization created:', data);
      
      toast({
        title: 'Organization Created',
        description: `Successfully created ${orgName} with access code ${accessCode}`,
      });
      
      setIsCreated(true);
      
    } catch (error: any) {
      console.error('Error creating organization:', error);
      toast({
        title: 'Error Creating Organization',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  if (isCreated) {
    return (
      <Card className="border-green-200 bg-green-50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-green-600" />
            <div>
              <p className="font-medium text-green-900">{orgName} is ready!</p>
              <p className="text-sm text-green-700">Access code: {accessCode}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Quick Organization Setup
        </CardTitle>
        <CardDescription>
          Set up Trinity Health Inc organization for your medical team
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="org-name">Organization Name</Label>
            <Input
              id="org-name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Trinity Health Inc"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="access-code">Access Code</Label>
            <div className="flex space-x-2">
              <Input
                id="access-code"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                placeholder="TH2024"
                maxLength={6}
              />
              <Button onClick={generateAccessCode} variant="outline" size="sm">
                Generate
              </Button>
            </div>
          </div>
        </div>
        
        <Button 
          onClick={createOrganization} 
          disabled={loading || !orgName || !accessCode}
          className="w-full"
        >
          {loading ? 'Creating...' : 'Create Organization'}
        </Button>
      </CardContent>
    </Card>
  );
};
