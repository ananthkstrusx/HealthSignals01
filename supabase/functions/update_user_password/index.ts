import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const PASSWORD_EXPIRATION_DAYS = 90;

// Password hashing utilities using Web Crypto API
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordData = encoder.encode(password);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordData,
    'PBKDF2',
    false,
    ['deriveBits']
  );
  
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  
  const hashArray = new Uint8Array(derivedBits);
  const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
  const hashHex = Array.from(hashArray).map(b => b.toString(16).padStart(2, '0')).join('');
  
  return `${saltHex}:${hashHex}`;
}

async function comparePassword(password: string, hash: string): Promise<boolean> {
  const [saltHex, hashHex] = hash.split(':');
  const encoder = new TextEncoder();
  
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map(byte => parseInt(byte, 16)));
  const passwordData = encoder.encode(password);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordData,
    'PBKDF2',
    false,
    ['deriveBits']
  );
  
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  
  const hashArray = new Uint8Array(derivedBits);
  const newHashHex = Array.from(hashArray).map(b => b.toString(16).padStart(2, '0')).join('');
  
  return newHashHex === hashHex;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }

  try {
    // Initialize Supabase admin client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Create user client with auth header to check permissions
    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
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

    // Verify the user making the request
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      throw new Error('Invalid authentication');
    }

    console.log('User authenticated:', user.id, user.email);

    // SECURITY: Check admin permissions via database function
    const { data: isAdmin, error: adminCheckError } = await supabaseUser
      .rpc('is_admin_or_super_user');

    if (adminCheckError) {
      console.error('Error checking admin status:', adminCheckError);
      throw new Error('Permission verification failed');
    }
    
    console.log('Is admin:', isAdmin);
    
    if (!isAdmin) {
      console.error('User lacks admin privileges');
      throw new Error('Insufficient permissions - admin access required');
    }

    const { userId, password, requirePasswordChange = false } = await req.json();

    if (!userId || !password) {
      throw new Error('Missing required fields: userId and password');
    }

    // Get IP address and user agent for audit logging
    const ipAddress = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    console.log('Updating password for user:', userId);

    // STEP 1: Get profile email first (critical for email-first lookup)
    let profileEmail: string | null = null;
    try {
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('contact_email')
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        console.error('Error fetching profile for password update:', profileError);
      } else if (profile?.contact_email) {
        profileEmail = String(profile.contact_email).trim().toLowerCase();
      }
    } catch (profileLookupError) {
      console.error('Exception fetching profile for password update:', profileLookupError);
    }

    if (!profileEmail) {
      console.error('Cannot proceed without profile email');
      return new Response(
        JSON.stringify({ 
          error: 'User profile does not have an email address. Please add an email first.',
          success: false 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400 
        }
      );
    }

    // STEP 2: Email-first auth user lookup
    let existingUserEmail: string | null = null;
    let existingUserMetadata: any = {};
    let notificationEmail: string | null = null;
    let authUserId: string | null = null;
    let hadExistingAuthUser = false;
    let updateError: any = null;
    let foundByEmail = false;

    // Try to find auth user by email first (this is the source of truth)
    try {
      const { data: usersByEmail, error: emailLookupError } = await supabaseAdmin.auth.admin.listUsers();
      
      if (!emailLookupError && usersByEmail?.users) {
        const emailMatch = usersByEmail.users.find(
          u => u.email?.trim().toLowerCase() === profileEmail
        );
        
        if (emailMatch) {
          console.log(`Found auth user by email: ${emailMatch.id} for profile: ${userId}`);
          existingUserEmail = emailMatch.email ?? profileEmail;
          existingUserMetadata = emailMatch.user_metadata || {};
          authUserId = emailMatch.id;
          hadExistingAuthUser = true;
          foundByEmail = true;
          notificationEmail = existingUserEmail;

          // Log ID mismatch if it exists
          if (emailMatch.id !== userId) {
            console.warn(`⚠️ Profile/Auth ID mismatch: profile=${userId}, auth=${emailMatch.id}, email=${profileEmail}`);
            console.log('Using email-matched auth user for password update');
          }
        }
      }
    } catch (emailLookupError) {
      console.error('Exception during email lookup:', emailLookupError);
    }

    // If not found by email, try by profile ID as fallback
    if (!hadExistingAuthUser) {
      try {
        const { data: authUserData, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(userId);
        if (!authUserError && authUserData?.user) {
          console.log(`Found auth user by profile ID: ${userId}`);
          existingUserEmail = authUserData.user.email ?? null;
          existingUserMetadata = authUserData.user.user_metadata || {};
          authUserId = authUserData.user.id;
          hadExistingAuthUser = true;
          notificationEmail = existingUserEmail;

          // Check if emails match
          const authEmail = existingUserEmail?.trim().toLowerCase();
          if (authEmail && authEmail !== profileEmail) {
            console.warn(`⚠️ Email mismatch: profile email=${profileEmail}, auth email=${authEmail}`);
            console.log('Will update auth email to match profile');
          }
        }
      } catch (authLookupError) {
        console.error('Exception fetching auth user by ID:', authLookupError);
      }
    }

    // STEP 3: Create new auth user if none exists
    if (!hadExistingAuthUser) {
      console.log('No existing auth user found. Creating new auth user for profile:', userId);
      try {
        const { data: createData, error: createError } = await supabaseAdmin.auth.admin.createUser({
          email: profileEmail,
          password: password,
          email_confirm: true,
          user_metadata: {
            requirePasswordChange,
            profileId: userId, // Store profile ID in metadata for reference
          }
        });

        if (createError) {
          console.error('Error creating auth user:', createError);
          
          // Check for duplicate email error (shouldn't happen after email lookup, but just in case)
          if (createError.message?.includes('already registered') || createError.message?.includes('duplicate')) {
            return new Response(
              JSON.stringify({ 
                error: `Email ${profileEmail} is already registered. Please contact support.`,
                success: false,
                code: 'email_exists'
              }),
              { 
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400 
              }
            );
          }
          
          throw createError;
        }

        console.log('Auth user created successfully:', createData.user?.id);
        authUserId = createData.user?.id ?? userId;
        existingUserEmail = createData.user?.email ?? profileEmail;
        existingUserMetadata = createData.user?.user_metadata || { requirePasswordChange, profileId: userId };
        notificationEmail = existingUserEmail;
        
        // Log if created auth ID doesn't match profile ID
        if (authUserId !== userId) {
          console.warn(`⚠️ Created auth user ID (${authUserId}) differs from profile ID (${userId})`);
        }
      } catch (createErr) {
        console.error('Failed to create auth user:', createErr);
        return new Response(
          JSON.stringify({ 
            error: 'Failed to create user account. Please try again or contact support.',
            success: false,
            details: createErr instanceof Error ? createErr.message : String(createErr)
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500 
          }
        );
      }
    }

    // NOTE: Password history check is currently disabled to ensure admin and user
    // password changes always succeed, even if the same password was used before.
    // We still store hashes for audit/history, but we no longer block on reuse.
    const isAdminReset = user.id !== userId;
    const passwordHash = await hashPassword(password);
    console.log('Password history validation disabled. isAdminReset:', isAdminReset, 'adminId:', user.id, 'targetUserId:', userId);

    // If you later want to re‑enable history checks, you can use the stored hashes
    // in password_history and compare with comparePassword(), but avoid blocking
    // critical admin flows like manual password resets.

    const normalizedAuthEmail = existingUserEmail?.trim().toLowerCase() ?? null;
    const shouldUpdateEmail = !foundByEmail && normalizedAuthEmail !== profileEmail;

    // Only update existing auth users. Newly created users already have the correct
    // password and metadata set via createUser.
    if (hadExistingAuthUser && authUserId) {
      const updatePayload: any = {
        password,
        user_metadata: {
          ...existingUserMetadata,
          requirePasswordChange,
          profileId: userId, // Always store profile ID reference
        },
      };

      // Only update email if:
      // 1. We didn't find the user by email (foundByEmail=false)
      // 2. The current auth email doesn't match the profile email
      if (shouldUpdateEmail) {
        console.log(`Updating auth email from '${existingUserEmail}' to '${profileEmail}'`);
        updatePayload.email = profileEmail;
        updatePayload.email_confirm = true;
      }

      console.log(`Updating auth user: ${authUserId} (password + ${shouldUpdateEmail ? 'email' : 'metadata only'})`);

      // Update the user's password (and email if needed) using admin privileges
      const { data: updateData, error: updateErrorLocal } = await supabaseAdmin.auth.admin.updateUserById(
        authUserId,
        updatePayload
      );

      updateError = updateErrorLocal;

      // Keep our in-memory email in sync if it changed
      if (!updateError && updateData?.user?.email) {
        existingUserEmail = updateData.user.email;
        notificationEmail = updateData.user.email;
      }
    }
    if (updateError) {
      console.error('Error updating user password:', updateError);
      
      // Log failed attempt to audit
      await supabaseAdmin.from('password_change_audit_log').insert({
        user_id: userId,
        changed_by: user.id,
        changed_by_email: user.email,
        ip_address: ipAddress,
        user_agent: userAgent,
        change_type: user.id === userId ? 'self_change' : 'admin_reset',
        success: false,
        failure_reason: updateError.message
      });
      
      // Return user-friendly error message for weak password
      if ((updateError as any).code === 'weak_password') {
        return new Response(
          JSON.stringify({ 
            error: 'Password must contain at least: one lowercase letter, one uppercase letter, one number, and one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)',
            success: false,
            code: 'weak_password'
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400 
          }
        );
      }
      
      throw updateError;
    }

    console.log('Password updated successfully for user:', userId);

    // Calculate password expiration date (90 days from now)
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + PASSWORD_EXPIRATION_DAYS);

    // Store password hash in history
    try {
      const { error: insertHistoryError } = await supabaseAdmin
        .from('password_history')
        .insert({
          user_id: userId,
          password_hash: passwordHash
        });

      if (insertHistoryError) {
        console.error('Error storing password history:', insertHistoryError);
        // Don't fail the password update if history storage fails
      } else {
        console.log('Password history updated for user:', userId);
      }
    } catch (historyStoreError) {
      console.error('Exception storing password history:', historyStoreError);
      // Don't fail the password update if history storage fails
    }

    // Update password expiration in profiles
    try {
      await supabaseAdmin
        .from('profiles')
        .update({ 
          password_expires_at: expirationDate.toISOString(),
          password_last_changed_at: new Date().toISOString()
        })
        .eq('id', userId);
      console.log('Password expiration updated for user:', userId);
    } catch (expirationError) {
      console.error('Error updating password expiration:', expirationError);
    }

    // Log successful password change to audit log
    try {
      await supabaseAdmin.from('password_change_audit_log').insert({
        user_id: userId,
        changed_by: user.id,
        changed_by_email: user.email,
        ip_address: ipAddress,
        user_agent: userAgent,
        change_type: user.id === userId ? 'self_change' : 'admin_reset',
        success: true,
        metadata: {
          expires_at: expirationDate.toISOString(),
          changed_at: new Date().toISOString()
        }
      });
      console.log('Password change audit log created for user:', userId);
    } catch (auditError) {
      console.error('Error creating audit log:', auditError);
    }

    // Send password change notification email
    const userEmail = notificationEmail || profileEmail || existingUserEmail;
    if (userEmail) {
      try {
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-password-change-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
          },
          body: JSON.stringify({
            email: userEmail,
            user_id: userId,
            changed_at: new Date().toISOString(),
            ip_address: req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown',
            user_agent: req.headers.get('user-agent') || 'Admin password change'
          })
        });

        if (!emailResponse.ok) {
          console.error('Failed to send password change email:', await emailResponse.text());
        } else {
          console.log('Password change notification sent to:', userEmail);
        }
      } catch (emailError) {
        console.error('Error sending password change email:', emailError);
        // Don't fail the password change if email fails
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Password updated successfully',
        requirePasswordChange,
        expires_at: expirationDate.toISOString(),
        expires_in_days: PASSWORD_EXPIRATION_DAYS
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error in update_user_password function:', error);
    const dynamicOrigin = req.headers.get('origin');
    const dynamicCorsHeaders = getSecureCorsHeaders(dynamicOrigin || undefined);
    
    return new Response(
      JSON.stringify({ 
        error: (error instanceof Error ? error.message : String(error)) || 'Internal server error',
        success: false 
      }),
      { 
        headers: { ...dynamicCorsHeaders, 'Content-Type': 'application/json' },
        status: 400 
      }
    );
  }
});
