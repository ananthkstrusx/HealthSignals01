-- Remove sample authentication data - keep only real events
DELETE FROM security_audit_log 
WHERE user_id = '525f5a5a-125a-4ce8-a3f7-df9aef1235f5' 
  AND action IN ('login_success', 'login_failed', 'auth_failed')
  AND ip_address IN ('192.168.1.100', '192.168.1.101', '203.0.113.42');