-- SECURITY FIX: Update senior care tables to reference public.profiles instead of auth.users
-- This fixes the "permission denied for table users" error and enables proper RLS

-- Drop existing foreign key constraints
ALTER TABLE public.senior_care_messages 
  DROP CONSTRAINT IF EXISTS senior_care_messages_senior_id_fkey,
  DROP CONSTRAINT IF EXISTS senior_care_messages_sender_id_fkey,
  DROP CONSTRAINT IF EXISTS senior_care_messages_recipient_id_fkey;

ALTER TABLE public.senior_communication_logs
  DROP CONSTRAINT IF EXISTS senior_communication_logs_senior_id_fkey,
  DROP CONSTRAINT IF EXISTS senior_communication_logs_initiator_id_fkey;

ALTER TABLE public.senior_wellness_messages
  DROP CONSTRAINT IF EXISTS senior_wellness_messages_senior_id_fkey;

ALTER TABLE public.senior_health_updates
  DROP CONSTRAINT IF EXISTS senior_health_updates_senior_id_fkey;

-- Add new foreign key constraints referencing public.profiles
ALTER TABLE public.senior_care_messages
  ADD CONSTRAINT senior_care_messages_senior_id_fkey 
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT senior_care_messages_sender_id_fkey 
    FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT senior_care_messages_recipient_id_fkey 
    FOREIGN KEY (recipient_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.senior_communication_logs
  ADD CONSTRAINT senior_communication_logs_senior_id_fkey 
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD CONSTRAINT senior_communication_logs_initiator_id_fkey 
    FOREIGN KEY (initiator_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.senior_wellness_messages
  ADD CONSTRAINT senior_wellness_messages_senior_id_fkey 
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.senior_health_updates
  ADD CONSTRAINT senior_health_updates_senior_id_fkey 
    FOREIGN KEY (senior_id) REFERENCES public.profiles(id) ON DELETE CASCADE;