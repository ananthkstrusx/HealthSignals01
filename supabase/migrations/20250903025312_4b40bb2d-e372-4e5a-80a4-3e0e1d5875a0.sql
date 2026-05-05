-- Phase 4: Replace client-side payment storage with secure server-side table
CREATE TABLE IF NOT EXISTS public.consultation_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consultation_id uuid,
  payment_method text NOT NULL,
  amount numeric(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  status text NOT NULL DEFAULT 'pending',
  payment_date timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on consultation_payments
ALTER TABLE public.consultation_payments ENABLE ROW LEVEL SECURITY;

-- Create secure policies for consultation_payments
CREATE POLICY "Users can view their own payments" ON public.consultation_payments
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create their own payments" ON public.consultation_payments
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can manage all payments" ON public.consultation_payments
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Add update trigger for consultation_payments
CREATE TRIGGER update_consultation_payments_updated_at
BEFORE UPDATE ON public.consultation_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();