
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const getCorsHeaders = (req: Request) => {
  const origin = req.headers.get('origin') || '';
  console.log('Request origin:', origin);
  const headers = getSecureCorsHeaders(origin);
  console.log('CORS headers set:', Object.keys(headers));
  return headers;
};

// Fetch valid roles dynamically from database
const getValidRoles = async (supabaseClient: any): Promise<string[]> => {
  const { data, error } = await supabaseClient.rpc('get_valid_roles');
  
  if (error) {
    console.error('Error fetching valid roles:', error);
    // Fallback to known roles if database query fails
    return [
      'patient',
      'senior',
      'family_member',
      'nurse',
      'physician',
      'pa_admin',
      'org_admin',
      'super_user',
      'ml_researcher',
      'trial_user',
      'medical_provider'
    ];
  }
  
  return data || [];
};

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  
  console.log(`=== CREATE USER FUNCTION START ===`);
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Origin:', req.headers.get('origin'));
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('Handling CORS preflight request');
    return new Response(null, { 
      status: 204,
      headers: corsHeaders 
    });
  }

  try {
    // Validate request method
    if (req.method !== 'POST') {
      console.error('Invalid method:', req.method);
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }
    
    // Check authorization header
    const authHeader = req.headers.get('authorization');
    console.log('Auth header present:', !!authHeader);
    console.log('Auth header length:', authHeader?.length || 0);
    
    if (!authHeader) {
      console.error('SECURITY: No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Validate environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    console.log('Environment check:');
    console.log('- SUPABASE_URL:', !!supabaseUrl);
    console.log('- SUPABASE_ANON_KEY:', !!supabaseAnonKey);
    console.log('- SUPABASE_SERVICE_ROLE_KEY:', !!serviceRoleKey);
    
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      console.error('CRITICAL: Missing environment variables');
      return new Response(
        JSON.stringify({ error: 'Service configuration error' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Initialize Supabase clients
    console.log('Initializing Supabase clients...');
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      },
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    });

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Helper: fast auth user lookup by email with graceful fallbacks
    const findAuthUserByEmail = async (emailToFind: string) => {
      try {
        const anyAdmin = (supabaseAdmin.auth.admin as any);
        if (typeof anyAdmin.getUserByEmail === 'function') {
          const { data } = await anyAdmin.getUserByEmail(emailToFind);
          if (data?.user) return data.user;
        }
      } catch (e) {
        console.log('getUserByEmail failed:', (e as Error).message);
      }
      try {
        const perPage = 1000;
        for (let page = 1; page <= 10; page++) {
          const { data, error } = await (supabaseAdmin.auth.admin as any).listUsers({ page, perPage });
          if (error) {
            console.log('listUsers error page', page, (error as any)?.message || error);
            break;
          }
          const users = data?.users ?? [];
          const found = users.find((u: any) => (u.email || '').toLowerCase() === (emailToFind || '').toLowerCase());
          if (found) return found;
          if (!users.length) break;
        }
      } catch (e) {
        console.log('listUsers pagination failed:', (e as Error).message);
      }
      try {
        const { data } = await (supabaseAdmin.auth.admin as any).listUsers();
        const users = data?.users ?? [];
        const found = users.find((u: any) => (u.email || '').toLowerCase() === (emailToFind || '').toLowerCase());
        if (found) return found;
      } catch (e) {
        console.log('listUsers() fallback failed:', (e as Error).message);
      }
      return null;
    };
    const reconcileProfile = async (
      userId: string,
      userData: {
        email: string;
        firstName?: string;
        lastName?: string;
        role: string;
        organizationId?: string | null;
      }
    ) => {
      console.log('Starting profile reconciliation for user:', userId);
      
      try {
        // Check if profile exists first
        const { data: existingProfile, error: checkError } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', userId)
          .maybeSingle();

        if (checkError) {
          console.error('Error checking for existing profile:', checkError);
          throw checkError;
        }

        if (existingProfile) {
          console.log('Profile exists, updating...');
          // Update existing profile
          const { data: updated, error: updateError } = await supabaseAdmin
            .from('profiles')
            .update({
              contact_email: userData.email,
              first_name: userData.firstName,
              last_name: userData.lastName,
              organization_id: userData.organizationId || null,
              is_active: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', userId)
            .select()
            .single();

          if (updateError) {
            console.error('Error updating profile:', updateError);
            throw updateError;
          }
          
          console.log('Profile updated successfully:', updated.id);
          return updated;
        } else {
          console.log('Profile does not exist, creating new...');
          // Create new profile
          const { data: inserted, error: insertError } = await supabaseAdmin
            .from('profiles')
            .insert({
              id: userId,
              contact_email: userData.email,
              first_name: userData.firstName,
              last_name: userData.lastName,
              organization_id: userData.organizationId || null,
              is_active: true
            })
            .select()
            .single();

          if (insertError) {
            console.error('Error inserting profile:', insertError);
            throw insertError;
          }
          
          console.log('Profile created successfully:', inserted.id);
          return inserted;
        }
      } catch (e) {
        console.error('Profile reconciliation failed:', e);
        throw e;
      }
    };

    const reconcileRole = async (
      userId: string,
      role: string
    ) => {
      console.log('Starting role reconciliation for user:', userId, 'role:', role);
      
      try {
        // Check if role exists
        const { data: existing, error: checkError } = await supabaseAdmin
          .from('user_roles')
          .select('id, role')
          .eq('user_id', userId)
          .maybeSingle();

        if (checkError) {
          console.error('Error checking for existing role:', checkError);
          throw checkError;
        }

        if (existing) {
          console.log('Role exists, updating...');
          const { error: updateError } = await supabaseAdmin
            .from('user_roles')
            .update({ role, updated_at: new Date().toISOString() })
            .eq('user_id', userId);
            
          if (updateError) {
            console.error('Error updating role:', updateError);
            throw updateError;
          }
          console.log('Role updated successfully');
        } else {
          console.log('Role does not exist, creating new...');
          const { error: insertError } = await supabaseAdmin
            .from('user_roles')
            .insert({ user_id: userId, role });
            
          if (insertError) {
            console.error('Error inserting role:', insertError);
            throw insertError;
          }
          console.log('Role created successfully');
        }
      } catch (e) {
        console.error('Role reconciliation failed:', e);
        throw e;
      }
    };

    // Authenticate user
    console.log('Verifying user authentication...');
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    
    if (userError) {
      console.error('User authentication error:', userError);
      return new Response(
        JSON.stringify({ 
          error: 'Authentication failed',
          details: userError.message 
        }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    if (!user) {
      console.error('No user found in token');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('User authenticated successfully:', user.id, user.email);

    // SECURITY FIX: Check user permissions via database function
    console.log('Checking user permissions via secure database function...');
    const { data: isAdmin, error: adminCheckError } = await supabaseUser
      .rpc('is_admin_or_super_user');

    if (adminCheckError) {
      console.error('Error checking admin status:', adminCheckError);
      return new Response(
        JSON.stringify({ 
          error: 'Permission verification failed',
          details: adminCheckError.message 
        }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    console.log('Is admin:', isAdmin);
    
    if (!isAdmin) {
      console.error('SECURITY: Insufficient permissions');
      return new Response(
        JSON.stringify({ 
          error: 'Access denied. Administrator privileges required.'
        }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Parse and validate request body
    console.log('Parsing request body...');
    let body;
    try {
      body = await req.json();
      console.log('Request body parsed successfully');
      console.log('Body keys:', Object.keys(body));
    } catch (parseError) {
      console.error('Failed to parse request body:', parseError);
      return new Response(
        JSON.stringify({ error: 'Invalid JSON in request body' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const {
      email,
      contact_email,
      first_name,
      firstName,
      last_name,
      lastName,
      role,
      password,
      organization_id,
      organizationId
    } = body;

    const normalizedEmail = email || contact_email;
    const normalizedFirstName = first_name ?? firstName;
    const normalizedLastName = last_name ?? lastName;
    const normalizedOrgId = organization_id ?? organizationId;
    const normalizedPassword = password;

    console.log('Normalized user data:', { 
      email: normalizedEmail, 
      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      role, 
      organizationId: normalizedOrgId,
      hasPassword: !!normalizedPassword
    });

    // SECURITY: Validate input
    if (!normalizedEmail || !role) {
      return new Response(
        JSON.stringify({ error: 'Email and role are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // SECURITY: Validate password if provided
    if (normalizedPassword) {
      if (normalizedPassword.length < 8) {
        return new Response(
          JSON.stringify({ error: 'Password must be at least 8 characters' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!/[A-Z]/.test(normalizedPassword)) {
        return new Response(
          JSON.stringify({ error: 'Password must contain at least one uppercase letter' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!/[a-z]/.test(normalizedPassword)) {
        return new Response(
          JSON.stringify({ error: 'Password must contain at least one lowercase letter' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!/[0-9]/.test(normalizedPassword)) {
        return new Response(
          JSON.stringify({ error: 'Password must contain at least one number' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!/[^A-Za-z0-9]/.test(normalizedPassword)) {
        return new Response(
          JSON.stringify({ error: 'Password must contain at least one special character' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // SECURITY: Validate role dynamically against database enum
    console.log('Fetching valid roles from database...');
    const validRoles = await getValidRoles(supabaseAdmin);
    console.log('Valid roles:', validRoles);
    
    if (!validRoles.includes(role)) {
      console.error('Invalid role specified:', role);
      return new Response(
        JSON.stringify({ 
          error: 'Invalid role specified',
          validRoles: validRoles,
          receivedRole: role
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Quick check for existing user
    const existingUser = await findAuthUserByEmail(normalizedEmail as string);
    
    if (existingUser) {
      console.log('User already exists in auth.users, reconciling profile and role...');
      
      try {
        // Synchronously create/update profile and role
        await reconcileProfile(existingUser.id, {
          email: normalizedEmail,
          firstName: normalizedFirstName,
          lastName: normalizedLastName,
          role: role,
          organizationId: normalizedOrgId
        });
        
        await reconcileRole(existingUser.id, role);
        
        console.log('Profile and role reconciliation completed successfully');

        return new Response(
          JSON.stringify({ 
            user: existingUser, 
            status: 'reconciled',
            message: 'User already exists, profile and role updated successfully'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } catch (reconcileError) {
        console.error('Failed to reconcile existing user:', reconcileError);
        return new Response(
          JSON.stringify({ 
            error: 'Failed to update user profile',
            details: reconcileError instanceof Error ? reconcileError.message : String(reconcileError)
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Use provided password or generate secure random password
    const userPassword = normalizedPassword || 
      Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('')
        .substring(0, 24) + 'Aa1!'; // Ensure complexity requirements
    
    console.log(normalizedPassword 
      ? 'Creating new user with provided password'
      : 'Creating new user with secure random password'
    );
    
    // Create new user in auth
    const { data: authUser, error: createUserError } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password: userPassword,
      email_confirm: true,
      user_metadata: {
        first_name: normalizedFirstName,
        last_name: normalizedLastName,
        role: role,
        requirePasswordChange: !normalizedPassword // Only require change if password was auto-generated
      }
    })

    if (createUserError) {
      console.error('Auth user creation error:', createUserError);
      
      // For email_exists errors, try to find the user and reconcile
      const existingUser = await findAuthUserByEmail(normalizedEmail as string);
      if (existingUser) {
        console.log('Found existing user after create error, reconciling...');
        
        try {
          await reconcileProfile(existingUser.id, {
            email: normalizedEmail,
            firstName: normalizedFirstName,
            lastName: normalizedLastName,
            role: role,
            organizationId: normalizedOrgId
          });
          
          await reconcileRole(existingUser.id, role);

          return new Response(
            JSON.stringify({ 
              user: existingUser, 
              status: 'reconciled',
              message: 'User already exists, profile and role updated successfully'
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } catch (reconcileError) {
          console.error('Failed to reconcile after create error:', reconcileError);
          return new Response(
            JSON.stringify({ 
              error: 'User exists but failed to update profile',
              details: reconcileError instanceof Error ? reconcileError.message : String(reconcileError)
            }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // If we can't find the user, return error
      return new Response(
        JSON.stringify({ error: (createUserError as any)?.message || 'Auth error' }), 
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // User created successfully - create profile and role synchronously
    console.log('Auth user created, creating profile and role...');
    
    try {
      await reconcileProfile(authUser.user.id, {
        email: normalizedEmail,
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        role: role,
        organizationId: normalizedOrgId
      });
      
      await reconcileRole(authUser.user.id, role);
      
      console.log('User, profile, and role created successfully');

      return new Response(
        JSON.stringify({ 
          user: authUser.user, 
          status: 'created',
          message: 'User created successfully with profile and role'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (setupError) {
      console.error('Failed to set up profile/role for new user:', setupError);
      
      // User was created in auth but profile/role setup failed
      // We should still return the user but indicate the error
      return new Response(
        JSON.stringify({ 
          user: authUser.user, 
          status: 'partial',
          message: 'User created but profile setup failed',
          error: setupError instanceof Error ? setupError.message : String(setupError)
        }),
        { status: 207, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('=== EDGE FUNCTION ERROR ===');
    console.error('Error type:', error instanceof Error ? error.constructor.name : 'unknown');
    console.error('Error message:', error instanceof Error ? error.message : String(error));
    console.error('Error stack:', error instanceof Error ? error.stack : 'no stack');
    console.error('=== END ERROR DETAILS ===');
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
