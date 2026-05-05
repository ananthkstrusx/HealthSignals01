-- Drop the broken protect_super_users trigger and function with CASCADE
DROP TRIGGER IF EXISTS protect_super_users_trigger ON user_roles;
DROP FUNCTION IF EXISTS protect_super_users() CASCADE;

-- Now update users with no organization to Forecura Global Inc
UPDATE profiles 
SET organization_id = '48496081-47af-474e-915c-4d8ca973eadb'
WHERE organization_id IS NULL;