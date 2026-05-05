
-- Ensure asubramanian@trustr.ai and asubramanian@forecura.ai have ml_researcher role
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'ml_researcher'::user_role
FROM auth.users u
WHERE u.email IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai')
ON CONFLICT (user_id, role) DO NOTHING;
