-- Assign patient role to user forecurabharatdevicea2@gmail.com
INSERT INTO public.user_roles (user_id, role)
VALUES ('bbb23013-5ca5-47bf-8cea-aeda499c3caa', 'patient')
ON CONFLICT (user_id, role) DO NOTHING;