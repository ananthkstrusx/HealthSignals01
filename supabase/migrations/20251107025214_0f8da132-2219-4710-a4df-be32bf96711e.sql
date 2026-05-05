-- Add super_user role for the three specified email addresses
DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Add asubramanian@forecura.ai
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'asubramanian@forecura.ai' LIMIT 1;
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'super_user'::user_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RAISE NOTICE 'Added super_user role for asubramanian@forecura.ai (user_id: %)', v_user_id;
  ELSE
    RAISE NOTICE 'User asubramanian@forecura.ai not found';
  END IF;

  -- Add asubramanian@forecura.online
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'asubramanian@forecura.online' LIMIT 1;
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'super_user'::user_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RAISE NOTICE 'Added super_user role for asubramanian@forecura.online (user_id: %)', v_user_id;
  ELSE
    RAISE NOTICE 'User asubramanian@forecura.online not found';
  END IF;

  -- Add asubramanian@trustr.ai
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'asubramanian@trustr.ai' LIMIT 1;
  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'super_user'::user_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    
    RAISE NOTICE 'Added super_user role for asubramanian@trustr.ai (user_id: %)', v_user_id;
  ELSE
    RAISE NOTICE 'User asubramanian@trustr.ai not found';
  END IF;
END $$;