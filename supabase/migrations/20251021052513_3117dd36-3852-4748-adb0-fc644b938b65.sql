-- Create cameras table for configurable camera zones
CREATE TABLE IF NOT EXISTS public.cameras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  camera_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  area_type TEXT NOT NULL CHECK (area_type IN ('common_area', 'hallway', 'dining', 'recreation', 'kitchen', 'entrance', 'garden', 'other')),
  stream_url TEXT,
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'error', 'maintenance')),
  metadata JSONB DEFAULT '{}',
  is_bedroom BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cameras ENABLE ROW LEVEL SECURITY;

-- Create policies for cameras
CREATE POLICY "Users can view their own cameras"
ON public.cameras
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own cameras"
ON public.cameras
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cameras"
ON public.cameras
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cameras"
ON public.cameras
FOR DELETE
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_cameras_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_cameras_updated_at
BEFORE UPDATE ON public.cameras
FOR EACH ROW
EXECUTE FUNCTION public.update_cameras_updated_at();

-- Create index for faster queries
CREATE INDEX idx_cameras_user_id ON public.cameras(user_id);
CREATE INDEX idx_cameras_status ON public.cameras(status);
CREATE INDEX idx_cameras_area_type ON public.cameras(area_type);