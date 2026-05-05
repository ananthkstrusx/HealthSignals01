-- Grant ML researcher access to priyadarshan62@gmail.com
-- User ID from auth logs: 29f2650c-3b93-4eac-8682-d053877ac398

INSERT INTO public.user_roles (user_id, role)
VALUES ('29f2650c-3b93-4eac-8682-d053877ac398', 'ml_researcher')
ON CONFLICT (user_id, role) DO NOTHING;