-- Fix missing user_roles for existing users
-- This ensures all users with profiles have a corresponding role in user_roles

-- Insert missing roles for Chris Frank and any other users
INSERT INTO user_roles (user_id, role)
SELECT p.id, 'super_user'
FROM profiles p
WHERE p.contact_email IN ('cfrank@trustr.ai')
  AND NOT EXISTS (
    SELECT 1 FROM user_roles ur WHERE ur.user_id = p.id
  )
ON CONFLICT (user_id, role) DO NOTHING;

-- Ensure all profiles have at least a patient role if no role exists
INSERT INTO user_roles (user_id, role)
SELECT p.id, 'patient'
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM user_roles ur WHERE ur.user_id = p.id
)
ON CONFLICT (user_id, role) DO NOTHING;