import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { createUsersWithWelcomeEmails } from '@/utils/batchUserCreation';
import { Loader2 } from 'lucide-react';

export default function CreateUsersUtil() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const usersToCreate = [
    {
      email: 'prema.subramanian22@gmail.com',
      firstName: 'Prema',
      lastName: 'Subramanian',
      role: 'patient',
    },
    {
      email: 'mmurphy@madriver.com',
      firstName: 'M',
      lastName: 'Murphy',
      role: 'patient',
    },
  ];

  const handleCreateUsers = async () => {
    setLoading(true);
    try {
      const result = await createUsersWithWelcomeEmails(usersToCreate);
      
      toast({
        title: 'Users Created',
        description: `Successfully created ${result.results.filter((r: any) => r.success).length} users and sent welcome emails.`,
      });

      console.log('User creation results:', result.results);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create users',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Batch User Creation</CardTitle>
          <CardDescription>
            Create user accounts and send welcome emails with password setup links
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Users to be created:</h3>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {usersToCreate.map((user) => (
                  <li key={user.email}>
                    {user.email} - {user.firstName} {user.lastName} ({user.role})
                  </li>
                ))}
              </ul>
            </div>

            <Button 
              onClick={handleCreateUsers} 
              disabled={loading}
              className="w-full"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Users & Send Welcome Emails
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
