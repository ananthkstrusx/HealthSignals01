-- Assign patient role to user forecurabharatdevicea1@gmail.com
INSERT INTO public.user_roles (user_id, role)
VALUES ('b97efa4d-ed28-4f6b-89c8-8993fe447c55', 'patient')
ON CONFLICT (user_id, role) DO NOTHING;