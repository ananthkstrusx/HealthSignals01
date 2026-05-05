import { supabase } from '@/integrations/supabase/client';
import { secureLog } from './secureLogger';

interface UserToCreate {
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export async function createUsersWithWelcomeEmails(users: UserToCreate[]) {
  try {
    // Create users via edge function
    const { data: createResults, error: createError } = await supabase.functions.invoke(
      'create-users-batch',
      {
        body: { users },
      }
    );

    if (createError) {
      secureLog.error('Batch user creation failed', { error: createError });
      throw createError;
    }

    // Send welcome emails for successfully created users
    const emailPromises = createResults.results
      .filter((result: any) => result.success && result.resetLink)
      .map((result: any) => {
        const user = users.find(u => u.email === result.email);
        return supabase.functions.invoke('send-welcome-email', {
          body: {
            email: result.email,
            firstName: user?.firstName || '',
            resetLink: result.resetLink,
          },
        });
      });

    await Promise.all(emailPromises);

    return {
      success: true,
      results: createResults.results,
    };
  } catch (error) {
    secureLog.error('Batch user creation with emails failed', { error });
    throw error;
  }
}
