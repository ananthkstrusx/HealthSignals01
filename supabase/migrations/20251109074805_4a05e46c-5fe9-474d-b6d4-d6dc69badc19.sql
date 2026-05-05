-- Create a function to get all valid roles from the user_role enum
CREATE OR REPLACE FUNCTION public.get_valid_roles()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT array_agg(enumlabel::text ORDER BY enumsortorder)
  FROM pg_enum
  WHERE enumtypid = 'public.user_role'::regtype;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_valid_roles() TO authenticated;

COMMENT ON FUNCTION public.get_valid_roles() IS 'Returns all valid user roles from the user_role enum type';
