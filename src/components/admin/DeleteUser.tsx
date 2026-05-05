
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SecureRoute } from '@/components/security/SecureRoute';
import { secureLog } from '@/utils/secureLogger';

export const DeleteUser: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { toast } = useToast();

  const resetStates = () => {
    setSuccess(false);
    setErrorMessage(null);
  };

  const deleteUser = async () => {
    if (!email) {
      toast({
        title: 'Error',
        description: 'Email is required',
        variant: 'destructive'
      });
      return;
    }

    resetStates();
    setLoading(true);
    
    try {
      // SECURITY: Use supabase.functions.invoke instead of raw fetch
      const { data, error } = await supabase.functions.invoke('delete_users', {
        body: { email }
      });

      if (error) {
        throw new Error(error.message || 'Failed to delete user');
      }
      
      toast({
        title: 'Success!',
        description: `User ${email} was deleted successfully.`,
      });
      
      setSuccess(true);
      setEmail('');
    } catch (error: any) {
      secureLog.error('Error deleting user', error);
      setErrorMessage(error.message || 'An unknown error occurred');
      toast({
        title: 'Error deleting user',
        description: error.message || 'An unknown error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SecureRoute requiredRole="admin">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Delete User</CardTitle>
          <CardDescription>Delete a user account by email address</CardDescription>
        </CardHeader>
      <CardContent className="space-y-4">
        {success && (
          <div className="bg-green-50 p-4 rounded-md text-green-800 mb-4">
            <p className="font-medium">User deleted successfully!</p>
            <p className="text-sm mt-2">
              You can now recreate this user with super_user privileges.
            </p>
          </div>
        )}
        
        {errorMessage && (
          <div className="bg-red-50 p-4 rounded-md text-red-800 mb-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 mt-0.5" />
            <div>
              <p className="font-medium">Error deleting user</p>
              <p className="text-sm mt-1">{errorMessage}</p>
              {errorMessage.includes('foreign key constraint') && (
                <p className="text-sm mt-2">
                  This error typically occurs when the user has related data in the system. 
                  You may need to delete related records first before removing the user.
                </p>
              )}
            </div>
          </div>
        )}
        
        <div className="space-y-2">
          <Label htmlFor="email">User Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              resetStates();
            }}
            placeholder="Email address of the user to delete"
            required
          />
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          onClick={deleteUser} 
          disabled={loading || !email}
          className="w-full"
          variant="destructive"
        >
          {loading ? 'Deleting...' : 'Delete User'}
        </Button>
      </CardFooter>
    </Card>
    </SecureRoute>
  );
};
