
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Building2 } from 'lucide-react';

interface CreateOrganizationFormProps {
  onOrganizationCreated: () => void;
}

export const CreateOrganizationForm: React.FC<CreateOrganizationFormProps> = ({
  onOrganizationCreated
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    access_code: ''
  });

  const generateAccessCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, access_code: code }));
  };

  const handleQuickAddTrusx = async () => {
    const trusxData = {
      name: 'Trusx Digital Solutions Inc',
      access_code: 'TRUSX1'
    };

    setFormData(trusxData);

    // Auto-submit
    await handleSubmitWithData(trusxData);
  };

  const handleSubmitWithData = async (data: typeof formData) => {
    setLoading(true);
    
    try {
      // Check for duplicate name
      const { data: existingName, error: nameCheckError } = await supabase
        .from('organizations')
        .select('id')
        .eq('name', data.name)
        .maybeSingle();
        
      if (nameCheckError) throw nameCheckError;
      
      if (existingName) {
        toast({
          title: 'Organization Already Exists',
          description: 'Trusx Digital Solutions Inc already exists.',
        });
        return;
      }
      
      // Check for duplicate access code
      const { data: existingCode, error: codeCheckError } = await supabase
        .from('organizations')
        .select('id')
        .eq('access_code', data.access_code)
        .maybeSingle();
        
      if (codeCheckError) throw codeCheckError;
      
      if (existingCode) {
        // Generate new code if exists
        generateAccessCode();
        return;
      }
      
      // Create the organization
      const { data: orgData, error } = await supabase
        .from('organizations')
        .insert({
          name: data.name,
          access_code: data.access_code,
          code: data.access_code
        })
        .select()
        .single();
        
      if (error) throw error;
      
      console.log('Organization created:', orgData);
      
      toast({
        title: 'Organization Created',
        description: `Successfully created ${data.name}`,
      });
      
      // Reset form
      setFormData({ name: '', access_code: '' });
      onOrganizationCreated();
      
    } catch (error: any) {
      console.error('Error creating organization:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create organization',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.access_code) {
      toast({
        title: 'Error',
        description: 'Please provide both organization name and access code',
        variant: 'destructive'
      });
      return;
    }

    await handleSubmitWithData(formData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Create New Organization
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <Button 
            onClick={handleQuickAddTrusx}
            variant="outline"
            className="mb-4"
            disabled={loading}
          >
            Quick Add: Trusx Digital Solutions Inc
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Organization Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter organization name"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="access_code">Access Code</Label>
            <div className="flex gap-2">
              <Input
                id="access_code"
                value={formData.access_code}
                onChange={(e) => setFormData(prev => ({ ...prev, access_code: e.target.value.toUpperCase() }))}
                placeholder="Access code"
                maxLength={6}
                required
              />
              <Button type="button" onClick={generateAccessCode} variant="outline">
                Generate
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Users will use this code to join your organization
            </p>
          </div>
          
          <Button 
            type="submit" 
            disabled={loading || !formData.name || !formData.access_code}
            className="w-full"
          >
            {loading ? 'Creating...' : 'Create Organization'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
