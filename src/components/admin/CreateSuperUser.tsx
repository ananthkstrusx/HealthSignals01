import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { secureLog } from '@/utils/secureLogger';

export const CreateSuperUser: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin } = useSecurePermissions(user?.id);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);
  const { toast } = useToast();

  if (!isAdmin()) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Access Denied</CardTitle>
          <CardDescription>Only administrators can create super users.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // SECURITY FIX: Generate cryptographically secure passwords
  const generateSecurePassword = (): string => {
    const length = 16;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => charset[byte % charset.length]).join('');
  };

  const createPredefinedUsers = async () => {
    setLoading(true);
    
    try {
      const usersToCreate = [
        {
          email: 'cfrank@trustr.ai',
          firstName: 'Chris',
          lastName: 'Frank',
          role: 'super_user' as const,
          password: generateSecurePassword()
        },
        {
          email: 'mmurphy@trustr.ai',
          firstName: 'Marta',
          lastName: 'Murphy',
          role: 'super_user' as const,
          password: generateSecurePassword()
        }
      ];
      
      const createdPasswords: string[] = [];
      
      for (const userData of usersToCreate) {
        // Check if user already exists
        const { data: existingUsers } = await supabase
          .from('profiles')
          .select('id')
          .eq('contact_email', userData.email)
          .limit(1);
          
        if (existingUsers && existingUsers.length > 0) {
          secureLog.log(`User ${userData.email} already exists, updating their role...`);
          
          // Update existing user to super_user role
          await supabase
            .from('profiles')
            .update({ 
              role: 'super_user',
              organization_id: '007b7e06-d4b2-4239-8a0d-b4e23bba716f'
            })
            .eq('contact_email', userData.email);
          
          // Add role to user_roles table
          const userProfile = existingUsers[0];
          await supabase
            .from('user_roles')
            .upsert({ 
              user_id: userProfile.id, 
              role: 'super_user' 
            }, { 
              onConflict: 'user_id,role' 
            });
            
          continue;
        }
        
        // Create new user with secure password
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: userData.email,
          password: userData.password,
          options: {
            data: {
              first_name: userData.firstName,
              last_name: userData.lastName,
              role: userData.role
            },
            emailRedirectTo: `${window.location.origin}/`
          }
        });
        
        if (authError) {
          throw authError;
        }
        
        if (!authData.user) {
          throw new Error(`User creation failed for ${userData.email}`);
        }
        
        // Update profile with super_user role and organization
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ 
            first_name: userData.firstName,
            last_name: userData.lastName,
            role: 'super_user',
            contact_email: userData.email,
            organization_id: '007b7e06-d4b2-4239-8a0d-b4e23bba716f'
          })
          .eq('id', authData.user.id);
        
        if (profileError) {
          throw profileError;
        }
        
        // Add role to user_roles table for new architecture
        const { error: roleError } = await supabase
          .from('user_roles')
          .insert({
            user_id: authData.user.id,
            role: 'super_user'
          });
          
        if (roleError) {
          throw roleError;
        }
        
        createdPasswords.push(`${userData.email}: ${userData.password}`);
      }
      
      toast({
        title: 'Success!',
        description: `Super users created. Passwords: ${createdPasswords.join(', ')} - Save these securely and change immediately.`,
      });
      
      setCreated(true);
    } catch (error: any) {
      secureLog.error('Error creating predefined users:', error);
      toast({
        title: 'Error creating users',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const createSuperUser = async () => {
    if (!email || !firstName || !lastName || !password) {
      toast({
        title: 'Missing information',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    
    try {
      // Standard signup flow with secure redirect
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            phone: phone,
            role: 'super_user'
          },
          emailRedirectTo: `${window.location.origin}/`
        }
      });
      
      if (authError) throw authError;
      
      if (!authData.user) {
        throw new Error("User creation failed");
      }
      
      // Update the profile with the super_user role
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          first_name: firstName,
          last_name: lastName,
          contact_phone: phone,
          role: 'super_user',
          contact_email: email
        })
        .eq('id', authData.user.id);
      
      if (profileError) throw profileError;
        
      // Add role to user_roles table for new architecture
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: authData.user.id,
          role: 'super_user'
        });
        
      if (roleError) {
        throw roleError;
      }
      
      toast({
        title: 'Success!',
        description: `Superuser ${firstName} ${lastName} was created. They can now log in with their email and password.`,
      });
      
      setCreated(true);
      resetForm();
    } catch (error: any) {
      secureLog.error('Error creating superuser:', error);
      toast({
        title: 'Error creating superuser',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEmail('');
    setFirstName('');
    setLastName('');
    setPhone('');
    setPassword('');
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Create Superuser</CardTitle>
        <CardDescription>Create a superuser account with all privileges</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {created ? (
          <div className="bg-green-50 p-4 rounded-md text-green-800">
            <p className="font-medium">Superuser created successfully!</p>
            <p className="text-sm mt-2">
              The user can now log in with their email and password.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="email">Email*</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name*</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name*</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password*</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong password (8+ chars, mixed case, numbers, symbols)"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
              />
            </div>
            
            <div className="border-t border-gray-200 pt-4 mt-4">
              <Button 
                variant="outline"
                onClick={createPredefinedUsers}
                disabled={loading}
                className="w-full"
              >
                {loading ? 'Creating...' : 'Create Chris Frank & Marta Murphy Super Users'}
              </Button>
            </div>
          </>
        )}
      </CardContent>
      {!created && (
        <CardFooter>
          <Button 
            onClick={createSuperUser} 
            disabled={loading || !email || !firstName || !lastName || !password}
            className="w-full"
          >
            {loading ? 'Creating...' : 'Create Superuser'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
};