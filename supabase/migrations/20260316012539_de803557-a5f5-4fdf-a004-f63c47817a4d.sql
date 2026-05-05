
-- Integration adapters table
CREATE TABLE public.integration_adapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  protocol text NOT NULL DEFAULT 'REST',
  api_endpoint text,
  auth_type text DEFAULT 'none',
  status text NOT NULL DEFAULT 'disconnected',
  events_today integer DEFAULT 0,
  last_heartbeat text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Integration adapter secrets table
CREATE TABLE public.integration_adapter_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  adapter_id uuid REFERENCES public.integration_adapters(id) ON DELETE CASCADE NOT NULL,
  secret_key text NOT NULL,
  secret_value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(adapter_id, secret_key)
);

-- Enable RLS
ALTER TABLE public.integration_adapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_adapter_secrets ENABLE ROW LEVEL SECURITY;

-- RLS policies for integration_adapters
CREATE POLICY "Authenticated users can view adapters"
  ON public.integration_adapters FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert adapters"
  ON public.integration_adapters FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update adapters"
  ON public.integration_adapters FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete adapters"
  ON public.integration_adapters FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS policies for integration_adapter_secrets
CREATE POLICY "Admins can view secrets"
  ON public.integration_adapter_secrets FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert secrets"
  ON public.integration_adapter_secrets FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update secrets"
  ON public.integration_adapter_secrets FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete secrets"
  ON public.integration_adapter_secrets FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Seed existing mock adapters
INSERT INTO public.integration_adapters (name, category, protocol, status, events_today, last_heartbeat) VALUES
  ('Philips IntelliVue', 'device', 'HL7 v2', 'connected', 1842, '2s ago'),
  ('GE CARESCAPE', 'device', 'IEEE 11073', 'connected', 923, '5s ago'),
  ('Mindray BeneVision', 'device', 'FHIR', 'degraded', 412, '45s ago'),
  ('Dräger Infinity', 'device', 'TCP', 'disconnected', 0, '12m ago'),
  ('LifeBot DREAMS', 'ems', 'REST/WS', 'connected', 287, '3s ago'),
  ('Epic EMR', 'emr', 'FHIR R4', 'connected', 3421, '1s ago'),
  ('Cerner HMS', 'emr', 'HL7 v2', 'connected', 1567, '2s ago'),
  ('Twilio SMS Gateway', 'messaging', 'REST', 'connected', 89, '1s ago'),
  ('Forecura AI Engine', 'ai', 'gRPC', 'connected', 4201, '1s ago'),
  ('Cardiovolt ECG', 'ai', 'REST', 'connected', 612, '2s ago'),
  ('Dräger Evita V800', 'ventilator', 'HL7 v2', 'connected', 534, '3s ago'),
  ('Hamilton C6', 'ventilator', 'Serial', 'connected', 321, '4s ago'),
  ('BD Alaris System', 'infusion', 'HL7 v2', 'connected', 1203, '2s ago'),
  ('B Braun Space', 'infusion', 'WiFi', 'degraded', 187, '30s ago'),
  ('Roche Cobas 6000', 'lab', 'HL7 ORU', 'connected', 2891, '1s ago'),
  ('Abbott Architect', 'lab', 'FHIR', 'connected', 1456, '2s ago'),
  ('Hillrom Centrella', 'bed', 'WiFi', 'connected', 743, '5s ago'),
  ('Stryker iBed', 'bed', 'WiFi', 'connected', 612, '3s ago'),
  ('RFID Patient ID', 'identity', 'RFID/NFC', 'connected', 4502, '1s ago');
