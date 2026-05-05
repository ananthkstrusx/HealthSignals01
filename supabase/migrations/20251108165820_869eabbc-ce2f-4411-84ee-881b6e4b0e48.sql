-- Add 'senior' and 'family_member' roles to the user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'senior';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'family_member';