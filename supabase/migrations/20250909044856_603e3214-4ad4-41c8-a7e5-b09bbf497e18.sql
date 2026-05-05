-- Add new role types to existing user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'government';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'ngo';