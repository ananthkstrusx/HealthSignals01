
-- Create table for physician availability schedules
CREATE TABLE IF NOT EXISTS public.physician_schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  physician_id UUID NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0 = Sunday, 6 = Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  break_start_time TIME,
  break_end_time TIME,
  max_appointments_per_slot INTEGER DEFAULT 1,
  slot_duration_minutes INTEGER DEFAULT 30,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for appointment payment details
CREATE TABLE IF NOT EXISTS public.appointment_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  payment_provider TEXT NOT NULL CHECK (payment_provider IN ('stripe', 'razorpay', 'paypal')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_intent_id TEXT,
  transaction_id TEXT,
  receipt_url TEXT,
  insurance_claim_id TEXT,
  insurance_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for appointment notifications/reminders
CREATE TABLE IF NOT EXISTS public.appointment_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('email', 'sms', 'push')),
  notification_timing TEXT NOT NULL CHECK (notification_timing IN ('24_hours', '1_hour', '15_minutes')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  sent_at TIMESTAMP WITH TIME ZONE,
  message_content TEXT,
  recipient_contact TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for appointment consent records
CREATE TABLE IF NOT EXISTS public.appointment_consents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL,
  physician_id UUID NOT NULL,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('data_sharing', 'recording', 'transcription')),
  granted BOOLEAN NOT NULL DEFAULT false,
  granted_at TIMESTAMP WITH TIME ZONE,
  revoked_at TIMESTAMP WITH TIME ZONE,
  consent_details JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for consultation reports
CREATE TABLE IF NOT EXISTS public.consultation_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  appointment_id UUID NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL,
  physician_id UUID NOT NULL,
  consultation_summary TEXT,
  physician_notes TEXT,
  test_recommendations JSONB DEFAULT '[]',
  prescription_details JSONB DEFAULT '{}',
  follow_up_required BOOLEAN DEFAULT false,
  follow_up_date DATE,
  report_pdf_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for appointment analytics
CREATE TABLE IF NOT EXISTS public.appointment_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  total_appointments INTEGER DEFAULT 0,
  virtual_appointments INTEGER DEFAULT 0,
  in_person_appointments INTEGER DEFAULT 0,
  cancelled_appointments INTEGER DEFAULT 0,
  no_show_appointments INTEGER DEFAULT 0,
  average_consultation_duration INTEGER, -- in minutes
  revenue_generated DECIMAL(10,2) DEFAULT 0,
  physician_utilization JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(date)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_physician_schedules_physician_day ON public.physician_schedules(physician_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_appointment_payments_appointment ON public.appointment_payments(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_notifications_appointment ON public.appointment_notifications(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_consents_appointment ON public.appointment_consents(appointment_id);
CREATE INDEX IF NOT EXISTS idx_consultation_reports_patient ON public.consultation_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointment_analytics_date ON public.appointment_analytics(date);

-- Enable RLS on all new tables
ALTER TABLE public.physician_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_analytics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for physician_schedules
CREATE POLICY "Users can view physician schedules" ON public.physician_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Physicians can manage their schedules" ON public.physician_schedules FOR ALL TO authenticated USING (auth.uid() = physician_id);

-- Create RLS policies for appointment_payments
CREATE POLICY "Users can view their appointment payments" ON public.appointment_payments FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = appointment_id AND (a.patient_id = auth.uid() OR a.physician_id = auth.uid())
  )
);
CREATE POLICY "Users can create appointment payments" ON public.appointment_payments FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = appointment_id AND a.patient_id = auth.uid()
  )
);

-- Create RLS policies for appointment_notifications
CREATE POLICY "Users can view their appointment notifications" ON public.appointment_notifications FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.appointments a 
    WHERE a.id = appointment_id AND (a.patient_id = auth.uid() OR a.physician_id = auth.uid())
  )
);

-- Create RLS policies for appointment_consents
CREATE POLICY "Users can view their appointment consents" ON public.appointment_consents FOR ALL TO authenticated USING (
  patient_id = auth.uid() OR physician_id = auth.uid()
);

-- Create RLS policies for consultation_reports
CREATE POLICY "Users can view their consultation reports" ON public.consultation_reports FOR SELECT TO authenticated USING (
  patient_id = auth.uid() OR physician_id = auth.uid()
);
CREATE POLICY "Physicians can create consultation reports" ON public.consultation_reports FOR INSERT TO authenticated WITH CHECK (
  physician_id = auth.uid()
);
CREATE POLICY "Physicians can update their consultation reports" ON public.consultation_reports FOR UPDATE TO authenticated USING (
  physician_id = auth.uid()
);

-- Create RLS policies for appointment_analytics (admin only)
CREATE POLICY "Admins can view appointment analytics" ON public.appointment_analytics FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  )
);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_physician_schedules_updated_at BEFORE UPDATE ON public.physician_schedules FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_appointment_payments_updated_at BEFORE UPDATE ON public.appointment_payments FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_appointment_notifications_updated_at BEFORE UPDATE ON public.appointment_notifications FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_appointment_consents_updated_at BEFORE UPDATE ON public.appointment_consents FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_consultation_reports_updated_at BEFORE UPDATE ON public.consultation_reports FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_appointment_analytics_updated_at BEFORE UPDATE ON public.appointment_analytics FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
