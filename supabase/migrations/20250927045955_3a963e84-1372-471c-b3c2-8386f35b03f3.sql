-- Create device calibration data table
CREATE TABLE public.device_calibration_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  device_type TEXT NOT NULL,
  device_model TEXT NOT NULL,
  calibration_factor NUMERIC NOT NULL,
  measurement_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  reference_lux_readings JSONB NOT NULL DEFAULT '[]'::jsonb,
  camera_brightness_readings JSONB NOT NULL DEFAULT '[]'::jsonb,
  calibration_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  calibration_quality_score NUMERIC,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ambient lux readings table
CREATE TABLE public.ambient_lux_readings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  estimated_lux NUMERIC NOT NULL,
  camera_brightness NUMERIC NOT NULL,
  device_type TEXT NOT NULL,
  device_model TEXT,
  calibration_factor NUMERIC,
  als_reading NUMERIC,
  measurement_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  scan_session_id UUID,
  reading_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.device_calibration_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ambient_lux_readings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for device_calibration_data
CREATE POLICY "Users can view their own calibration data"
ON public.device_calibration_data
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own calibration data"
ON public.device_calibration_data
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own calibration data"
ON public.device_calibration_data
FOR UPDATE
USING (auth.uid() = user_id);

-- Create RLS policies for ambient_lux_readings
CREATE POLICY "Users can view their own lux readings"
ON public.ambient_lux_readings
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own lux readings"
ON public.ambient_lux_readings
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_device_calibration_user_device ON public.device_calibration_data(user_id, device_type, device_model);
CREATE INDEX idx_ambient_lux_user_date ON public.ambient_lux_readings(user_id, reading_date);
CREATE INDEX idx_ambient_lux_session ON public.ambient_lux_readings(scan_session_id);

-- Create updated_at trigger for device_calibration_data
CREATE TRIGGER update_device_calibration_data_updated_at
  BEFORE UPDATE ON public.device_calibration_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();