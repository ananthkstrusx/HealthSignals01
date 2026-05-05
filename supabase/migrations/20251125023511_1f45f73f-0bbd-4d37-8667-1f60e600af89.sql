-- Create consent requests table
CREATE TABLE IF NOT EXISTS public.consent_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'expired')),
  notification_methods TEXT[] DEFAULT ARRAY['in_app'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  UNIQUE(senior_id, requester_id, scope, status)
);

-- Enable RLS
ALTER TABLE public.consent_requests ENABLE ROW LEVEL SECURITY;

-- Seniors can view their own consent requests
CREATE POLICY "Seniors can view their consent requests"
ON public.consent_requests
FOR SELECT
TO authenticated
USING (auth.uid() = senior_id);

-- Requesters can view their sent requests
CREATE POLICY "Requesters can view their sent requests"
ON public.consent_requests
FOR SELECT
TO authenticated
USING (auth.uid() = requester_id);

-- Care team members can create consent requests
CREATE POLICY "Care team can create consent requests"
ON public.consent_requests
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = requester_id);

-- Seniors can update their consent requests (approve/deny)
CREATE POLICY "Seniors can update their consent requests"
ON public.consent_requests
FOR UPDATE
TO authenticated
USING (auth.uid() = senior_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_consent_request_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_consent_requests_updated_at
BEFORE UPDATE ON public.consent_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_consent_request_updated_at();

-- Create index for faster queries
CREATE INDEX idx_consent_requests_senior_status ON public.consent_requests(senior_id, status);
CREATE INDEX idx_consent_requests_requester ON public.consent_requests(requester_id);