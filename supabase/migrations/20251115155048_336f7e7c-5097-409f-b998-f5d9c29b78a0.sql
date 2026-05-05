-- Insert sample authentication data for Account Security dashboard
-- Insert successful logins with different devices
INSERT INTO security_audit_log (user_id, action, resource_type, details, ip_address, user_agent)
VALUES 
  -- Successful login from Mac Browser (Mobile)
  ('525f5a5a-125a-4ce8-a3f7-df9aef1235f5', 'login_success', 'auth', 
   jsonb_build_object(
     'device', 'Mac Browser',
     'device_type', 'Mobile',
     'user_agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
     'provider', 'email',
     'method', 'password',
     'location', 'San Francisco, CA'
   ),
   '192.168.1.100', 
   'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  ),
  
  -- Successful login from Windows Browser (Desktop) - different device
  ('525f5a5a-125a-4ce8-a3f7-df9aef1235f5', 'login_success', 'auth',
   jsonb_build_object(
     'device', 'Windows Browser',
     'device_type', 'Desktop', 
     'user_agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
     'provider', 'email',
     'method', 'password',
     'location', 'New York, NY'
   ),
   '192.168.1.101',
   'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  ),
  
  -- Another successful login from Mac Browser
  ('525f5a5a-125a-4ce8-a3f7-df9aef1235f5', 'login_success', 'auth',
   jsonb_build_object(
     'device', 'Mac Browser',
     'device_type', 'Mobile',
     'user_agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
     'provider', 'email',
     'method', 'password',
     'location', 'San Francisco, CA'
   ),
   '192.168.1.100',
   'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  ),
  
  -- Failed login attempt
  ('525f5a5a-125a-4ce8-a3f7-df9aef1235f5', 'login_failed', 'auth',
   jsonb_build_object(
     'device', 'Unknown',
     'user_agent', 'curl/7.68.0',
     'provider', 'email',
     'error', 'Invalid credentials',
     'location', 'Unknown'
   ),
   '203.0.113.42',
   'curl/7.68.0'
  ),
  
  -- Suspicious activity - multiple failed attempts from same IP
  ('525f5a5a-125a-4ce8-a3f7-df9aef1235f5', 'auth_failed', 'auth',
   jsonb_build_object(
     'device', 'Unknown',
     'user_agent', 'python-requests/2.28.0',
     'provider', 'email',
     'error', 'Rate limit exceeded',
     'location', 'Unknown',
     'suspicious', true
   ),
   '203.0.113.42',
   'python-requests/2.28.0'
  );

-- Update timestamps to be recent (within last hour)
UPDATE security_audit_log 
SET created_at = NOW() - (random() * INTERVAL '1 hour')
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5' 
  AND action IN ('login_success', 'login_failed', 'auth_failed');